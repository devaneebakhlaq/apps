import React from 'react';
import { View } from 'react-native';
import { AppText } from './Text';

export function ScreenHeader({
  title,
  subtitle,
  rightAction,
}: {
  title: string;
  subtitle?: string;
  rightAction?: React.ReactNode;
}) {
  return (
    <View className="flex-row items-center justify-between gap-3 mb-4">
      <View className="flex-1">
        {subtitle ? (
          <AppText variant="caption" muted numberOfLines={1} className="mb-0.5">
            {subtitle}
          </AppText>
        ) : null}
        <AppText variant="title" numberOfLines={1}>
          {title}
        </AppText>
      </View>
      {rightAction ? <View className="shrink-0">{rightAction}</View> : null}
    </View>
  );
}
