import React from 'react';
import { Pressable, View, type ViewProps, type ViewStyle } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

type CardProps = ViewProps & {
  onPress?: () => void;
  delay?: number;
  className?: string;
  containerStyle?: ViewStyle;
};

export function Card({
  onPress,
  delay = 0,
  className = '',
  containerStyle,
  children,
  ...props
}: CardProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const hasFlex1 = /\bflex-1\b/.test(className);
  const outerFlex = hasFlex1 ? { flex: 1 } : undefined;
  const hasCustomBg = /\bbg-/.test(className);
  const baseSurface = hasCustomBg
    ? 'rounded-2xl border border-[#E2E8F0] dark:border-[#2B3A33] p-4'
    : 'rounded-2xl border border-[#E2E8F0] dark:border-[#2B3A33] bg-white dark:bg-[#1A2520] p-4';

  if (!onPress) {
    return (
      <Animated.View
        entering={FadeInDown.duration(220).delay(delay)}
        style={[outerFlex, containerStyle]}
      >
        <View className={`${baseSurface} ${className}`} {...props}>
          {children}
        </View>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      entering={FadeInDown.duration(220).delay(delay)}
      style={[outerFlex, animatedStyle, containerStyle]}
    >
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(0.985, { damping: 18, stiffness: 320 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 18, stiffness: 320 });
        }}
        className={`${baseSurface} ${className}`}
        {...props}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
