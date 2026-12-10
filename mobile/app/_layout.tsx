import '../global.css';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import * as Linking from 'expo-linking';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider, useAppTheme } from '../context/ThemeContext';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

function RootStack() {
  const { isDark, palette } = useAppTheme();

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

  return (
    <View className={isDark ? 'dark flex-1 bg-[#101714]' : 'flex-1 bg-[#F8FAFC]'}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.background },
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
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <BottomSheetModalProvider>
              <RootStack />
            </BottomSheetModalProvider>
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
