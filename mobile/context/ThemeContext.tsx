import { useColorScheme } from 'nativewind';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Appearance, Platform } from 'react-native';
import { Colors } from '../constants/theme';
import { tokenStorage } from '../services/storage';

type ThemeMode = 'light' | 'dark' | 'system';

type ThemeContextValue = {
  themeMode: ThemeMode;
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  palette: typeof Colors.light | typeof Colors.dark;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function syncNativeAppearance(mode: ThemeMode) {
  if (Platform.OS === 'web') return;
  try {
    Appearance.setColorScheme(mode === 'system' ? 'unspecified' : mode);
  } catch {
    // Ignore on platforms that do not support Appearance.setColorScheme
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { colorScheme, setColorScheme } = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');

  useEffect(() => {
    void tokenStorage.getThemeMode().then((saved) => {
      setThemeModeState(saved);
      setColorScheme(saved);
      syncNativeAppearance(saved);
    });
  }, [setColorScheme]);

  const setThemeMode = async (mode: ThemeMode) => {
    setThemeModeState(mode);
    setColorScheme(mode);
    syncNativeAppearance(mode);
    await tokenStorage.setThemeMode(mode);
  };

  const resolvedScheme =
    themeMode === 'system' ? (colorScheme ?? Appearance.getColorScheme() ?? 'light') : themeMode;
  const isDark = resolvedScheme === 'dark';

  return (
    <ThemeContext.Provider
      value={{
        themeMode,
        isDark,
        setThemeMode,
        palette: isDark ? Colors.dark : Colors.light,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useAppTheme must be used inside ThemeProvider');
  return ctx;
}
