import React from 'react';
import { Pressable, View, type ViewProps } from 'react-native';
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
};

export function Card({ onPress, delay = 0, className = '', children, ...props }: CardProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const body = (
    <Animated.View entering={FadeInDown.duration(240).delay(delay)}>
      <View
        className={`rounded-2xl border border-[#E2E8F0] dark:border-[#2B3A33] bg-white dark:bg-[#1A2520] p-4 ${className}`}
        {...props}
      >
        {children}
      </View>
    </Animated.View>
  );

  if (!onPress) return body;

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(0.985, { damping: 18, stiffness: 320 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 18, stiffness: 320 });
        }}
      >
        {body}
      </Pressable>
    </Animated.View>
  );
}
