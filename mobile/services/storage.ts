import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEYS = {
  accessToken: 'pocketdocs_access_token',
  refreshToken: 'pocketdocs_refresh_token',
  onboardingDone: 'pocketdocs_onboarding_done',
  themeMode: 'pocketdocs_theme_mode',
} as const;

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') return localStorage.getItem(key);
    return null;
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const tokenStorage = {
  async saveSession(accessToken: string, refreshToken: string) {
    await Promise.all([setItem(KEYS.accessToken, accessToken), setItem(KEYS.refreshToken, refreshToken)]);
  },
  async getAccessToken() {
    return getItem(KEYS.accessToken);
  },
  async getRefreshToken() {
    return getItem(KEYS.refreshToken);
  },
  async clearSession() {
    await Promise.all([deleteItem(KEYS.accessToken), deleteItem(KEYS.refreshToken)]);
  },
  async isOnboardingDone() {
    return (await getItem(KEYS.onboardingDone)) === 'true';
  },
  async setOnboardingDone() {
    await setItem(KEYS.onboardingDone, 'true');
  },
  async getThemeMode(): Promise<'light' | 'dark' | 'system'> {
    const val = await getItem(KEYS.themeMode);
    if (val === 'light' || val === 'dark' || val === 'system') return val;
    return 'system';
  },
  async setThemeMode(mode: 'light' | 'dark' | 'system') {
    await setItem(KEYS.themeMode, mode);
  },
};
