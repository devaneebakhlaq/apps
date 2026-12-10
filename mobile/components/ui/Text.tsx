import React from 'react';
import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

export type TextVariant = 'title' | 'heading' | 'subtitle' | 'body' | 'caption' | 'label';

type AppTextProps = RNTextProps & {
  variant?: TextVariant;
  muted?: boolean;
  className?: string;
};

const variantClasses: Record<TextVariant, string> = {
  title: 'text-3xl font-bold tracking-tight',
  heading: 'text-xl font-bold tracking-tight',
  subtitle: 'text-base font-semibold',
  body: 'text-base font-normal leading-6',
  caption: 'text-xs font-normal leading-4',
  label: 'text-sm font-medium',
};

export function AppText({
  variant = 'body',
  muted = false,
  className = '',
  ...props
}: AppTextProps) {
  const hasCustomColor = /\btext-(\[|white\b|black\b)/.test(className);
  const colorClass = hasCustomColor
    ? ''
    : muted
      ? 'text-[#758078] dark:text-[#9BA8A1]'
      : 'text-[#17221D] dark:text-[#F1F5F3]';

  return <RNText className={`${variantClasses[variant]} ${colorClass} ${className}`} {...props} />;
}
