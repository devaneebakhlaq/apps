import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setOnUnauthorized, type User } from '../services/api';
import { registerPushNotifications } from '../services/push';
import { tokenStorage } from '../services/storage';

type AuthContextValue = {
  user: User | null;
  isReady: boolean;
  hasOnboarded: boolean;
  completeOnboarding: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [hasOnboarded, setHasOnboarded] = useState(false);

  const handleUnauthorized = useCallback(() => {
    setUser(null);
  }, []);

  useEffect(() => {
    setOnUnauthorized(handleUnauthorized);
  }, [handleUnauthorized]);

  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      try {
        const [onboarded, access] = await Promise.all([
          tokenStorage.isOnboardingDone(),
          tokenStorage.getAccessToken(),
        ]);
        if (!mounted) return;
        setHasOnboarded(onboarded);
        if (access) {
          try {
            const { user: me } = await api.auth.me();
            if (mounted) {
              setUser(me);
              void registerPushNotifications();
            }
          } catch {
            await tokenStorage.clearSession();
          }
        }
      } finally {
        if (mounted) setIsReady(true);
      }
    }
    void hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  const completeOnboarding = async () => {
    await tokenStorage.setOnboardingDone();
    setHasOnboarded(true);
  };

  const signIn = async (email: string, password: string) => {
    const res = await api.auth.login({ email, password });
    await tokenStorage.saveSession(res.accessToken, res.refreshToken);
    setUser(res.user);
    void registerPushNotifications();
  };

  const signUp = async (input: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const res = await api.auth.register({ ...input, timezone });
    await tokenStorage.saveSession(res.accessToken, res.refreshToken);
    setUser(res.user);
    void registerPushNotifications();
  };

  const signOut = async () => {
    const refreshToken = await tokenStorage.getRefreshToken();
    if (refreshToken) {
      await api.auth.logout(refreshToken).catch(() => undefined);
    }
    await tokenStorage.clearSession();
    setUser(null);
  };

  const refreshUser = async () => {
    const { user: me } = await api.auth.me();
    setUser(me);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isReady,
        hasOnboarded,
        completeOnboarding,
        signIn,
        signUp,
        signOut,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
