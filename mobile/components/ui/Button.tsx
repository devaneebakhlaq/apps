import React from 'react';
import { ActivityIndicator, Pressable, Text, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  className?: string;
  style?: ViewStyle;
};

const containerVariants: Record<Variant, string> = {
  primary: 'bg-[#16A36A]',
  secondary: 'bg-[#E9F7EF] dark:bg-[#163426]',
  outline: 'bg-transparent border border-[#CBD5E1] dark:border-[#2B3A33]',
  ghost: 'bg-transparent',
  danger: 'bg-[#DC2626]',
};

const textVariants: Record<Variant, string> = {
  primary: 'text-white font-semibold text-base',
  secondary: 'text-[#16A36A] dark:text-[#4ADE80] font-semibold text-base',
  outline: 'text-[#17221D] dark:text-[#F1F5F3] font-semibold text-base',
  ghost: 'text-[#16A36A] font-semibold text-base',
  danger: 'text-white font-semibold text-base',
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  className = '',
  style,
}: ButtonProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const isDisabled = disabled || loading;
  const hasFlex1 = /\bflex-1\b/.test(className);

  return (
    <Animated.View style={[hasFlex1 ? { flex: 1 } : undefined, animatedStyle, style]}>
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        onPressIn={() => {
          if (!isDisabled) scale.value = withSpring(0.97, { damping: 18, stiffness: 320 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 18, stiffness: 320 });
        }}
        className={`min-h-[48px] flex-row items-center justify-center rounded-2xl px-4 py-3 ${containerVariants[variant]} ${isDisabled ? 'opacity-50' : ''} ${className}`}
      >
        {loading ? (
          <ActivityIndicator
            size="small"
            color={variant === 'primary' || variant === 'danger' ? '#FFFFFF' : '#16A36A'}
          />
        ) : (
          <View className="flex-row items-center justify-center gap-2">
            {icon}
            <Text className={textVariants[variant]} numberOfLines={1}>
              {label}
            </Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}
