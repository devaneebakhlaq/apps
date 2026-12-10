import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, type ViewProps, type ViewStyle } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Radius } from '../../constants/theme';
import { GlassView } from './GlassView';

type CardProps = ViewProps & {
  onPress?: () => void;
  delay?: number;
  className?: string;
  containerStyle?: ViewStyle;
  radius?: number;
  padding?: number;
  useBlur?: boolean;
  borderColor?: string;
  gradientColors?: readonly [string, string, ...string[]];
};

export function Card({
  onPress,
  delay = 0,
  className = '',
  containerStyle,
  radius = Radius.xl,
  padding = 16,
  useBlur = true,
  borderColor,
  gradientColors,
  children,
}: CardProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const hasFlex1 = /\bflex-1\b/.test(className);
  const outerFlex = hasFlex1 ? { flex: 1 } : undefined;

  const glassContent = (
    <GlassView
      radius={radius}
      padding={padding}
      useBlur={useBlur}
      borderColor={borderColor}
      gradientColors={gradientColors}
      className={className}
    >
      {children}
    </GlassView>
  );

  if (!onPress) {
    return (
      <Animated.View
        entering={FadeInDown.springify().damping(18).delay(delay)}
        style={[outerFlex, containerStyle]}
      >
        {glassContent}
      </Animated.View>
    );
  }

  return (
    <Animated.View
      entering={FadeInDown.springify().damping(18).delay(delay)}
      style={[outerFlex, animatedStyle, containerStyle]}
    >
      <Pressable
        onPress={() => {
          void Haptics.selectionAsync().catch(() => undefined);
          onPress();
        }}
        onPressIn={() => {
          scale.value = withSpring(0.97, { damping: 15, stiffness: 320 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 15, stiffness: 320 });
        }}
      >
        {glassContent}
      </Pressable>
    </Animated.View>
  );
}
