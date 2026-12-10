import React from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useAppTheme } from '../../context/ThemeContext';
import { Button } from './Button';
import { GlassView } from './GlassView';
import { IconBadge } from './IconBadge';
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
  const { isDark } = useAppTheme();

  return (
    <Animated.View entering={FadeIn.duration(260)}>
      <GlassView
        radius={28}
        padding={28}
        borderColor={isDark ? 'rgba(255,255,255,0.16)' : 'rgba(16,185,129,0.28)'}
        contentStyle={{ alignItems: 'center', borderStyle: 'dashed' }}
      >
        <IconBadge icon={icon} size={72} glow style={{ marginBottom: 16 }} />
        <AppText variant="heading" className="text-center mb-1.5">
          {title}
        </AppText>
        <AppText variant="caption" muted className="text-center max-w-[260px]">
          {description}
        </AppText>
        {actionLabel && onAction ? (
          <View className="mt-5 w-full">
            <Button label={actionLabel} onPress={onAction} variant="secondary" />
          </View>
        ) : null}
      </GlassView>
    </Animated.View>
  );
}
