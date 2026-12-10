import React from 'react';
import { Text, View } from 'react-native';
import { Colors, Fonts } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';

type Tone = 'expired' | 'expiring' | 'valid' | 'processing' | 'neutral';

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const { isDark } = useAppTheme();

  const stylesByTone: Record<Tone, { bg: string; border: string; text: string }> = {
    expired: {
      bg: Colors.status.expiredBg,
      border: 'rgba(251,113,133,0.34)',
      text: Colors.status.expired,
    },
    expiring: {
      bg: Colors.status.expiringBg,
      border: 'rgba(251,191,36,0.34)',
      text: isDark ? Colors.status.expiring : '#B45309',
    },
    valid: {
      bg: Colors.status.validBg,
      border: 'rgba(52,211,153,0.32)',
      text: isDark ? Colors.primaryBright : Colors.primaryPressed,
    },
    processing: {
      bg: Colors.status.processingBg,
      border: 'rgba(96,165,250,0.34)',
      text: isDark ? Colors.status.processing : '#1D4ED8',
    },
    neutral: {
      bg: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(11,31,23,0.06)',
      border: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(11,31,23,0.10)',
      text: isDark ? Colors.dark.textMuted : Colors.light.textMuted,
    },
  };

  const cfg = stylesByTone[tone];

  return (
    <View
      style={{
        alignSelf: 'flex-start',
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 4,
        backgroundColor: cfg.bg,
        borderWidth: 1,
        borderColor: cfg.border,
      }}
    >
      <Text
        numberOfLines={1}
        style={{
          fontFamily: Fonts.jakartaBold,
          fontSize: 11,
          color: cfg.text,
        }}
      >
        {label}
      </Text>
    </View>
  );
}
