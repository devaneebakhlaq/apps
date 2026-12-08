import React from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Button } from './Button';
import { AppText } from './Text';

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <Animated.View
      entering={FadeIn.duration(280)}
      className="items-center justify-center rounded-3xl border border-dashed border-[#CBD5E1] dark:border-[#2B3A33] bg-white dark:bg-[#1A2520] px-6 py-10"
    >
      <View className="mb-4 h-14 w-14 items-center justify-center rounded-2xl bg-[#E9F7EF] dark:bg-[#163426]">
        {icon}
      </View>
      <AppText variant="subtitle" className="text-center mb-1.5">
        {title}
      </AppText>
      <AppText variant="caption" muted className="text-center max-w-[260px]">
        {description}
      </AppText>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="secondary" className="mt-5" />
      ) : null}
    </Animated.View>
  );
}
