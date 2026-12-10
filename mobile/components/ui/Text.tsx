import React from 'react';
import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';
import { Colors, Fonts } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';

export type TextVariant =
  | 'title'
  | 'heading'
  | 'subtitle'
  | 'body'
  | 'caption'
  | 'label'
  | 'section';

type AppTextProps = RNTextProps & {
  variant?: TextVariant;
  muted?: boolean;
  faint?: boolean;
  className?: string;
};

const variantStyles: Record<TextVariant, TextStyle> = {
  title: {
    fontFamily: Fonts.soraBold,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.8,
  },
  heading: {
    fontFamily: Fonts.soraSemiBold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: Fonts.jakartaSemiBold,
    fontSize: 16,
    lineHeight: 22,
  },
  body: {
    fontFamily: Fonts.jakartaRegular,
    fontSize: 15,
    lineHeight: 22,
  },
  label: {
    fontFamily: Fonts.jakartaSemiBold,
    fontSize: 13.5,
    lineHeight: 18,
  },
  caption: {
    fontFamily: Fonts.jakartaMedium,
    fontSize: 12,
    lineHeight: 16,
  },
  section: {
    fontFamily: Fonts.jakartaBold,
    fontSize: 11.5,
    lineHeight: 16,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
};

export function AppText({
  variant = 'body',
  muted = false,
  faint = false,
  className = '',
  style,
  ...props
}: AppTextProps) {
  const { isDark } = useAppTheme();
  const hasCustomColor = /\btext-(\[#|\[rgb|\[hsl|white\b|black\b)/.test(className);
  const palette = isDark ? Colors.dark : Colors.light;
  const defaultColor = hasCustomColor
    ? undefined
    : faint || variant === 'section'
      ? palette.textFaint
      : muted
        ? palette.textMuted
        : palette.text;

  return (
    <RNText
      className={className}
      style={[
        variantStyles[variant],
        defaultColor ? { color: defaultColor } : undefined,
        style,
      ]}
      {...props}
    />
  );
}
