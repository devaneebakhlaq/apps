import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Easing, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Colors, Fonts } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { Card } from './Card';
import { AppText } from './Text';

type StatTone = 'neutral' | 'amber' | 'coral';

export function StatCard({
  label,
  value,
  tone = 'neutral',
  onPress,
  delay = 0,
}: {
  label: string;
  value: number;
  tone?: StatTone;
  onPress?: () => void;
  delay?: number;
}) {
  const { isDark } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion || value <= 0) {
      setDisplay(value);
      return;
    }
    setDisplay(0);
    progress.value = 0;
    progress.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) });
    const start = Date.now();
    const timer = setInterval(() => {
      const elapsed = Math.min(1, (Date.now() - start) / 700);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setDisplay(Math.round(value * eased));
      if (elapsed >= 1) clearInterval(timer);
    }, 32);
    return () => clearInterval(timer);
  }, [progress, reducedMotion, value]);

  const valueColor =
    tone === 'amber'
      ? Colors.status.expiring
      : tone === 'coral'
        ? Colors.status.expired
        : isDark
          ? Colors.dark.text
          : Colors.light.text;

  const glowColor =
    tone === 'amber'
      ? 'rgba(251,191,36,0.28)'
      : tone === 'coral'
        ? 'rgba(251,113,133,0.28)'
        : 'rgba(52,211,153,0.22)';

  return (
    <Card onPress={onPress} delay={delay} padding={14} className="flex-1" style={{ minHeight: 92 }}>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: -18,
          right: -18,
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: glowColor,
        }}
      />
      <AppText variant="caption" muted numberOfLines={1}>
        {label}
      </AppText>
      <AppText
        style={{
          fontFamily: Fonts.soraBold,
          fontSize: 32,
          lineHeight: 38,
          letterSpacing: -1,
          color: valueColor,
          marginTop: 6,
        }}
      >
        {display}
      </AppText>
    </Card>
  );
}
