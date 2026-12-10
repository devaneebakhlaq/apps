import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Colors, Glass, Gradients, Radius } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';

type GlassViewProps = {
  children?: React.ReactNode;
  radius?: number;
  padding?: number;
  intensity?: number;
  useBlur?: boolean;
  borderColor?: string;
  gradientColors?: readonly [string, string, ...string[]];
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  className?: string;
};

export function GlassView({
  children,
  radius = Radius.xl,
  padding,
  intensity,
  useBlur = true,
  borderColor,
  gradientColors,
  style,
  contentStyle,
  className = '',
}: GlassViewProps) {
  const { isDark } = useAppTheme();
  const palette = isDark ? Colors.dark : Colors.light;
  const shadow = isDark ? Glass.shadow : Glass.shadowLight;
  const resolvedIntensity =
    intensity ?? (isDark ? Glass.blurIntensity.dark : Glass.blurIntensity.light);
  const resolvedGradient =
    gradientColors ?? (isDark ? Gradients.glassDark : Gradients.glassLight);

  return (
    <View
      style={[
        {
          borderRadius: radius,
          shadowColor: shadow.color,
          shadowOpacity: shadow.opacity,
          shadowRadius: shadow.radius,
          shadowOffset: { width: 0, height: shadow.offsetY },
          elevation: isDark ? 6 : 3,
        },
        style,
      ]}
    >
      <View
        className={className}
        style={[
          {
            borderRadius: radius,
            overflow: 'hidden',
            borderWidth: Glass.borderWidth,
            borderColor: borderColor ?? palette.border,
            backgroundColor: useBlur
              ? isDark
                ? 'rgba(10, 18, 15, 0.42)'
                : 'rgba(255, 255, 255, 0.56)'
              : isDark
                ? 'rgba(14, 24, 20, 0.82)'
                : 'rgba(255, 255, 255, 0.84)',
            padding,
          },
          contentStyle,
        ]}
      >
        {useBlur ? (
          <BlurView
            tint={isDark ? 'dark' : 'light'}
            intensity={resolvedIntensity}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <LinearGradient
          colors={resolvedGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 16,
            right: 16,
            height: 1,
            backgroundColor: isDark ? Glass.highlight.dark : Glass.highlight.light,
            opacity: isDark ? 1 : 0.85,
          }}
        />
        {children}
      </View>
    </View>
  );
}
