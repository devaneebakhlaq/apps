import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Colors, Fonts, Gradients } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { GlassView } from './GlassView';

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
  const { isDark } = useAppTheme();
  const palette = isDark ? Colors.dark : Colors.light;
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const isDisabled = disabled || loading;
  const hasFlex1 = /\bflex-1\b/.test(className);

  const labelColor =
    variant === 'primary'
      ? '#04130D'
      : variant === 'secondary' || variant === 'ghost'
        ? isDark
          ? Colors.primaryBright
          : Colors.primaryPressed
        : variant === 'danger'
          ? Colors.status.expired
          : palette.text;

  const content = loading ? (
    <ActivityIndicator size="small" color={labelColor} />
  ) : (
    <View className="flex-row items-center justify-center gap-2">
      {icon}
      <Text
        numberOfLines={1}
        style={{
          color: labelColor,
          fontFamily: Fonts.jakartaBold,
          fontSize: 15,
        }}
      >
        {label}
      </Text>
    </View>
  );

  const handlePress = () => {
    if (isDisabled) return;
    if (variant === 'primary') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    } else {
      void Haptics.selectionAsync().catch(() => undefined);
    }
    onPress?.();
  };

  return (
    <Animated.View style={[hasFlex1 ? { flex: 1 } : undefined, animatedStyle, style]}>
      <Pressable
        onPress={handlePress}
        disabled={isDisabled}
        onPressIn={() => {
          if (!isDisabled) scale.value = withSpring(0.96, { damping: 15, stiffness: 320 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 15, stiffness: 320 });
        }}
        style={isDisabled ? { opacity: 0.45 } : undefined}
      >
        {variant === 'primary' ? (
          <View
            style={{
              minHeight: 54,
              borderRadius: 18,
              overflow: 'hidden',
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 18,
              shadowColor: Colors.primary,
              shadowOpacity: 0.4,
              shadowRadius: 24,
              shadowOffset: { width: 0, height: 8 },
              elevation: 8,
            }}
          >
            <LinearGradient
              colors={Gradients.primary}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 0,
                left: 14,
                right: 14,
                height: 1,
                backgroundColor: 'rgba(255,255,255,0.5)',
              }}
            />
            {content}
          </View>
        ) : variant === 'secondary' ? (
          <GlassView
            radius={18}
            contentStyle={{
              minHeight: 54,
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 18,
            }}
          >
            {content}
          </GlassView>
        ) : variant === 'danger' ? (
          <View
            style={{
              minHeight: 54,
              borderRadius: 18,
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 18,
              backgroundColor: 'rgba(251,113,133,0.08)',
              borderWidth: 1,
              borderColor: 'rgba(251,113,133,0.28)',
            }}
          >
            {content}
          </View>
        ) : variant === 'outline' ? (
          <View
            style={{
              minHeight: 54,
              borderRadius: 18,
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 18,
              borderWidth: 1,
              borderColor: palette.border,
              backgroundColor: 'transparent',
            }}
          >
            {content}
          </View>
        ) : (
          <View
            style={{
              minHeight: 44,
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 14,
            }}
          >
            {content}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}
