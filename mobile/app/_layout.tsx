import '../global.css';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Sora_600SemiBold, Sora_700Bold } from '@expo-google-fonts/sora';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { useFonts } from 'expo-font';
import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuroraBackground } from '../components/ui/AuroraBackground';
import { GlassToast } from '../components/ui/GlassToast';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { ThemeProvider, useAppTheme } from '../context/ThemeContext';
import { ToastProvider, useToast } from '../context/ToastContext';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

function RootStack({ fontsReady }: { fontsReady: boolean }) {
  const { isDark } = useAppTheme();
  const { user, isReady } = useAuth();
  const { showToast } = useToast();
  const themeFade = useSharedValue(1);

  useEffect(() => {
    themeFade.value = 0.6;
    themeFade.value = withTiming(1, { duration: 250 });
  }, [isDark, themeFade]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: themeFade.value }));

  useEffect(() => {
    if (fontsReady && isReady) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [fontsReady, isReady]);

  useEffect(() => {
    const handleUrl = (url: string | null) => {
      if (!url) return;
      const parsed = Linking.parse(url);
      if (parsed.path === 'reset-password' && typeof parsed.queryParams?.token === 'string') {
        router.push({
          pathname: '/(auth)/reset-password',
          params: { token: parsed.queryParams.token },
        });
      }
    };

    void Linking.getInitialURL().then(handleUrl);
    const sub = Linking.addEventListener('url', (event) => handleUrl(event.url));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let mounted = true;
    let subReceive: { remove: () => void } | undefined;
    let subResponse: { remove: () => void } | undefined;

    const navigateForData = (data: Record<string, unknown> | undefined) => {
      if (!user || !data) return;
      const type = data.type;
      const documentId = typeof data.documentId === 'string' ? data.documentId : undefined;
      if ((type === 'processing_complete' || type === 'processing_failed') && documentId) {
        router.push(`/documents/${documentId}`);
      } else if (type === 'expiry') {
        router.push('/reminders');
      }
    };

    void (async () => {
      try {
        const Notifications = await import('expo-notifications');
        if (!mounted) return;

        subReceive = Notifications.addNotificationReceivedListener((notification) => {
          const content = notification.request.content;
          const data = (content.data ?? {}) as Record<string, unknown>;
          const type = data.type;
          const tone =
            type === 'processing_failed'
              ? 'coral'
              : type === 'expiry'
                ? 'amber'
                : 'emerald';
          void Haptics.notificationAsync(
            tone === 'coral'
              ? Haptics.NotificationFeedbackType.Error
              : Haptics.NotificationFeedbackType.Success,
          ).catch(() => undefined);
          showToast({
            title: content.title ?? 'PocketDocs',
            message: content.body ?? '',
            tone,
            onPress: () => navigateForData(data),
          });
        });

        subResponse = Notifications.addNotificationResponseReceivedListener((response) => {
          const data = (response.notification.request.content.data ?? {}) as Record<string, unknown>;
          navigateForData(data);
        });

        const lastResponse = await Notifications.getLastNotificationResponseAsync();
        if (lastResponse && mounted) {
          const data = (lastResponse.notification.request.content.data ?? {}) as Record<string, unknown>;
          navigateForData(data);
        }
      } catch {
        // Ignore when native notifications module is unavailable
      }
    })();

    return () => {
      mounted = false;
      subReceive?.remove();
      subResponse?.remove();
    };
  }, [showToast, user]);

  if (!fontsReady) {
    return <View className="flex-1 bg-[#05090A]" />;
  }

  return (
    <Animated.View
      style={[{ flex: 1 }, fadeStyle]}
      className={isDark ? 'dark flex-1' : 'flex-1'}
    >
      <AuroraBackground />
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: 'transparent' },
          animation: 'fade_from_bottom',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(onboarding)" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="documents/scan" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="documents/upload" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="documents/[id]" />
        <Stack.Screen name="documents/edit/[id]" />
        <Stack.Screen name="reminders/index" />
        <Stack.Screen name="notifications/index" />
        <Stack.Screen name="categories/index" />
        <Stack.Screen name="settings/index" />
      </Stack>
      <GlassToast />
    </Animated.View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Sora_600SemiBold,
    Sora_700Bold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>
              <BottomSheetModalProvider>
                <RootStack fontsReady={fontsLoaded || Boolean(fontError)} />
              </BottomSheetModalProvider>
            </ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
