import { router } from 'expo-router';

export function safeGoBack(fallback: '/' | '/(tabs)/home' | '/(tabs)/documents' | '/(auth)/login' = '/') {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallback);
  }
}
