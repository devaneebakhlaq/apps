import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { BrandLogo } from '../components/BrandLogo';
import { AppText } from '../components/ui/Text';
import { Colors, Fonts, Gradients } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useAppTheme } from '../context/ThemeContext';

export default function SplashRoute() {
  const { isReady, hasOnboarded, user } = useAuth();
  const { isDark } = useAppTheme();
  const palette = isDark ? Colors.dark : Colors.light;
  const barWidth = useSharedValue(0);

  useEffect(() => {
    barWidth.value = withTiming(120, { duration: 700 });
  }, [barWidth]);

  useEffect(() => {
    if (!isReady) return;
    const timer = setTimeout(() => {
      if (!hasOnboarded) {
        router.replace('/(onboarding)');
      } else if (!user) {
        router.replace('/(auth)/login');
      } else {
        router.replace('/(tabs)/home');
      }
    }, 650);
    return () => clearTimeout(timer);
  }, [isReady, hasOnboarded, user]);

  const barStyle = useAnimatedStyle(() => ({ width: barWidth.value }));

  return (
    <View className="flex-1 items-center justify-center bg-transparent px-6">
      <Animated.View
        entering={ZoomIn.springify().damping(14).stiffness(160)}
        style={{
          shadowColor: Colors.primary,
          shadowOpacity: 0.45,
          shadowRadius: 40,
          shadowOffset: { width: 0, height: 10 },
          elevation: 12,
        }}
      >
        <BrandLogo size={136} />
      </Animated.View>

      <Animated.View
        entering={FadeInDown.duration(350).delay(150)}
        className="mt-6 items-center"
      >
        <Text
          style={{
            fontFamily: Fonts.soraBold,
            fontSize: 32,
            letterSpacing: -1,
            color: palette.text,
          }}
        >
          Pocket
          <Text style={{ color: isDark ? Colors.primaryBright : Colors.primaryPressed }}>
            Docs
          </Text>
        </Text>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.duration(350).delay(260)}
        className="mt-1.5 items-center"
      >
        <AppText variant="caption" muted>
          Your documents. Safe. Smart.
        </AppText>
      </Animated.View>

      <View
        style={{
          position: 'absolute',
          bottom: 56,
          width: 120,
          height: 4,
          borderRadius: 999,
          overflow: 'hidden',
          backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(11,31,23,0.12)',
        }}
      >
        <Animated.View style={[{ height: '100%', borderRadius: 999, overflow: 'hidden' }, barStyle]}>
          <LinearGradient
            colors={Gradients.primary}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>
    </View>
  );
}
