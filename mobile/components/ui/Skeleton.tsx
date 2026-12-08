import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

export function SkeletonBox({ className = '' }: { className?: string }) {
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.9, { duration: 850 }), -1, true);
  }, [opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={style}
      className={`rounded-xl bg-[#E2E8F0] dark:bg-[#22302A] ${className}`}
    />
  );
}

export function DocumentSkeleton() {
  return (
    <View className="rounded-2xl border border-[#E2E8F0] dark:border-[#2B3A33] bg-white dark:bg-[#1A2520] p-4 mb-3 gap-3">
      <View className="flex-row items-center justify-between">
        <SkeletonBox className="h-5 w-48" />
        <SkeletonBox className="h-5 w-20 rounded-full" />
      </View>
      <SkeletonBox className="h-4 w-32" />
      <View className="flex-row gap-2">
        <SkeletonBox className="h-6 w-24 rounded-full" />
        <SkeletonBox className="h-6 w-24 rounded-full" />
      </View>
    </View>
  );
}
