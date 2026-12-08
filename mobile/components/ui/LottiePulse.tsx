import LottieView from 'lottie-react-native';
import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

// Minimal valid Lottie pulse animation so no remote asset fetch is required.
const PULSE_ANIMATION = {
  v: '5.7.4',
  fr: 30,
  ip: 0,
  op: 60,
  w: 120,
  h: 120,
  nm: 'Pulse',
  ddd: 0,
  assets: [],
  layers: [
    {
      ddd: 0,
      ind: 1,
      ty: 4,
      nm: 'Ring',
      sr: 1,
      ks: {
        o: {
          a: 1,
          k: [
            { t: 0, s: [90], e: [20] },
            { t: 45, s: [20], e: [90] },
            { t: 60, s: [90] },
          ],
        },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [60, 60, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: {
          a: 1,
          k: [
            { t: 0, s: [50, 50, 100], e: [105, 105, 100] },
            { t: 45, s: [105, 105, 100], e: [50, 50, 100] },
            { t: 60, s: [50, 50, 100] },
          ],
        },
      },
      shapes: [
        {
          ty: 'el',
          p: { a: 0, k: [0, 0] },
          s: { a: 0, k: [90, 90] },
          nm: 'Ellipse',
        },
        {
          ty: 'st',
          c: { a: 0, k: [0.086, 0.639, 0.416, 1] },
          o: { a: 0, k: 100 },
          w: { a: 0, k: 8 },
          nm: 'Stroke',
        },
      ],
      ip: 0,
      op: 60,
      st: 0,
    },
  ],
};

function WebPulse({ size }: { size: number }) {
  const scale = useSharedValue(0.85);
  useEffect(() => {
    scale.value = withRepeat(withTiming(1.08, { duration: 900 }), -1, true);
  }, [scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View
      style={[{ width: size, height: size }, style]}
      className="rounded-full border-4 border-[#16A36A] bg-[#E9F7EF] dark:bg-[#163426]"
    />
  );
}

export function LottiePulse({ size = 84 }: { size?: number }) {
  if (Platform.OS === 'web') {
    return <WebPulse size={size} />;
  }
  return (
    <View style={{ width: size, height: size }}>
      <LottieView source={PULSE_ANIMATION} autoPlay loop style={{ width: size, height: size }} />
    </View>
  );
}
