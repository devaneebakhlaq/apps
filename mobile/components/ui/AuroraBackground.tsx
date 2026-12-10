import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Colors } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';

type OrbConfig = {
  size: number;
  colors: [string, string];
  style: { top?: number; bottom?: number; left?: number; right?: number };
  dx: number;
  dy: number;
  duration: number;
};

function DriftingOrb({ orb, reducedMotion }: { orb: OrbConfig; reducedMotion: boolean }) {
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const sc = useSharedValue(1);

  useEffect(() => {
    if (reducedMotion) return;
    tx.value = withRepeat(
      withTiming(orb.dx, { duration: orb.duration, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
    ty.value = withRepeat(
      withTiming(orb.dy, { duration: orb.duration + 2500, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
    sc.value = withRepeat(
      withTiming(1.08, { duration: orb.duration + 1200, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [orb.dx, orb.dy, orb.duration, reducedMotion, sc, tx, ty]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: sc.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: orb.size,
          height: orb.size,
          borderRadius: orb.size / 2,
          overflow: 'hidden',
          ...orb.style,
        },
        animStyle,
      ]}
    >
      <LinearGradient
        colors={orb.colors}
        start={{ x: 0.2, y: 0.2 }}
        end={{ x: 0.85, y: 0.85 }}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

export function AuroraBackground() {
  const { isDark } = useAppTheme();
  const reducedMotion = useReducedMotion();

  const orbs: OrbConfig[] = isDark
    ? [
        {
          size: 380,
          colors: ['rgba(16,185,129,0.36)', 'rgba(16,185,129,0.0)'],
          style: { top: -120, left: -110 },
          dx: 18,
          dy: 16,
          duration: 14000,
        },
        {
          size: 320,
          colors: ['rgba(13,148,136,0.28)', 'rgba(13,148,136,0.0)'],
          style: { top: 210, right: -110 },
          dx: -18,
          dy: 20,
          duration: 16000,
        },
        {
          size: 280,
          colors: ['rgba(30,58,138,0.28)', 'rgba(30,58,138,0.0)'],
          style: { bottom: -80, left: -70 },
          dx: 16,
          dy: -16,
          duration: 18000,
        },
      ]
    : [
        {
          size: 380,
          colors: ['rgba(110,231,183,0.52)', 'rgba(110,231,183,0.0)'],
          style: { top: -120, left: -100 },
          dx: 18,
          dy: 16,
          duration: 14000,
        },
        {
          size: 320,
          colors: ['rgba(153,246,228,0.55)', 'rgba(153,246,228,0.0)'],
          style: { top: 200, right: -110 },
          dx: -18,
          dy: 20,
          duration: 16000,
        },
        {
          size: 280,
          colors: ['rgba(186,230,253,0.48)', 'rgba(186,230,253,0.0)'],
          style: { bottom: -80, left: -60 },
          dx: 16,
          dy: -16,
          duration: 18000,
        },
      ];

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: isDark ? Colors.dark.background : Colors.light.background },
      ]}
    >
      {orbs.map((orb, idx) => (
        <DriftingOrb key={idx} orb={orb} reducedMotion={reducedMotion} />
      ))}
      <LinearGradient
        colors={
          isDark
            ? ['rgba(5,9,10,0.05)', 'rgba(5,9,10,0.55)']
            : ['rgba(238,245,242,0.05)', 'rgba(238,245,242,0.45)']
        }
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
