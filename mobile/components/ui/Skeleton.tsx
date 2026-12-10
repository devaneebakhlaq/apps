import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useAppTheme } from '../../context/ThemeContext';
import { GlassView } from './GlassView';

export function SkeletonBox({ className = '' }: { className?: string }) {
  const { isDark } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const translateX = useSharedValue(-120);

  useEffect(() => {
    if (reducedMotion) return;
    translateX.value = withRepeat(withTiming(260, { duration: 1300 }), -1, false);
  }, [reducedMotion, translateX]);

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View
      className={`overflow-hidden rounded-xl ${className}`}
      style={{
        backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(11,31,23,0.08)',
      }}
    >
      <Animated.View style={[StyleSheet.absoluteFill, shimmerStyle, { width: 140 }]}>
        <LinearGradient
          colors={
            isDark
              ? ['transparent', 'rgba(255,255,255,0.08)', 'transparent']
              : ['transparent', 'rgba(255,255,255,0.55)', 'transparent']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

export function DocumentSkeleton() {
  return (
    <GlassView useBlur={false} padding={16} style={{ marginBottom: 12 }}>
      <View className="gap-3">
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
    </GlassView>
  );
}
