import { router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { BrandLogo } from '../components/BrandLogo';
import { AppText } from '../components/ui/Text';
import { useAuth } from '../context/AuthContext';

export default function SplashRoute() {
  const { isReady, hasOnboarded, user } = useAuth();

  useEffect(() => {
    if (!isReady) return;
    void SplashScreen.hideAsync().catch(() => undefined);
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

  return (
    <View className="flex-1 items-center justify-center bg-[#F8FAFC] dark:bg-[#101714] px-6">
      <Animated.View entering={ZoomIn.springify().damping(14).stiffness(160)}>
        <BrandLogo size={92} />
      </Animated.View>
      <Animated.View
        entering={FadeInDown.duration(400).delay(140)}
        className="mt-5 items-center"
      >
        <AppText variant="title" className="text-[#17221D] dark:text-[#F1F5F3]">
          PocketDocs
        </AppText>
        <AppText variant="caption" muted className="mt-1">
          Personal Document Vault & Assistant
        </AppText>
      </Animated.View>
    </View>
  );
}
