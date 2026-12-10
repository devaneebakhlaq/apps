import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { Colors, Gradients } from '../../constants/theme';

export type IconTone = 'emerald' | 'amber' | 'coral' | 'sky';

const toneMap: Record<
  IconTone,
  { gradient: readonly [string, string]; border: string; glow: string }
> = {
  emerald: {
    gradient: Gradients.emeraldIcon,
    border: 'rgba(52,211,153,0.28)',
    glow: Colors.primary,
  },
  amber: {
    gradient: Gradients.amberIcon,
    border: 'rgba(251,191,36,0.32)',
    glow: Colors.status.expiring,
  },
  coral: {
    gradient: Gradients.coralIcon,
    border: 'rgba(251,113,133,0.32)',
    glow: Colors.status.expired,
  },
  sky: {
    gradient: Gradients.skyIcon,
    border: 'rgba(96,165,250,0.32)',
    glow: Colors.status.processing,
  },
};

export function IconBadge({
  icon,
  tone = 'emerald',
  size = 46,
  glow = false,
  style,
}: {
  icon: React.ReactNode;
  tone?: IconTone;
  size?: number;
  glow?: boolean;
  style?: ViewStyle;
}) {
  const cfg = toneMap[tone];
  const radius = Math.round(size * 0.32);

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: radius,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: cfg.border,
        },
        glow
          ? {
              shadowColor: cfg.glow,
              shadowOpacity: 0.35,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 4 },
              elevation: 6,
            }
          : undefined,
        style,
      ]}
    >
      <LinearGradient
        colors={cfg.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {icon}
    </View>
  );
}
