import { router, useFocusEffect } from 'expo-router';
import {
  Bell,
  CalendarClock,
  ChevronRight,
  Folder,
  HardDrive,
  LogOut,
  Moon,
  Settings,
  Sun,
} from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandLogo } from '../../components/BrandLogo';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { AppText } from '../../components/ui/Text';
import { Colors, formatBytes } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const { themeMode, setThemeMode, palette } = useAppTheme();
  const [usage, setUsage] = useState({ documents: 0, bytes: 0 });

  useFocusEffect(
    useCallback(() => {
      void api.users
        .storageUsage()
        .then(setUsage)
        .catch(() => undefined);
    }, []),
  );

  const initials = (user?.fullName ?? 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714]" edges={['top']}>
      <ScrollView contentContainerClassName="px-5 pt-4 pb-12 gap-4">
        <AppText variant="title" className="text-2xl">
          Profile
        </AppText>

        <Card className="flex-row items-center gap-4">
          <View className="h-14 w-14 items-center justify-center rounded-2xl bg-[#16A36A]">
            <AppText variant="heading" className="text-white">
              {initials}
            </AppText>
          </View>
          <View className="flex-1">
            <AppText variant="subtitle">{user?.fullName}</AppText>
            <AppText variant="caption" muted>
              {user?.email}
            </AppText>
            <AppText variant="caption" muted className="mt-0.5">
              Timezone: {user?.timezone ?? 'UTC'}
            </AppText>
          </View>
        </Card>

        <Card className="gap-2">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <HardDrive size={18} color={Colors.primary} />
              <AppText variant="subtitle">Vault Storage</AppText>
            </View>
            <AppText variant="label" className="text-[#16A36A]">
              {formatBytes(usage.bytes)}
            </AppText>
          </View>
          <AppText variant="caption" muted>
            {usage.documents} document{usage.documents === 1 ? '' : 's'} stored privately
          </AppText>
        </Card>

        <Card className="gap-3">
          <AppText variant="subtitle">Appearance</AppText>
          <View className="flex-row gap-2">
            {(['system', 'light', 'dark'] as const).map((mode) => {
              const active = themeMode === mode;
              return (
                <Pressable
                  key={mode}
                  onPress={() => void setThemeMode(mode)}
                  className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-xl py-2.5 ${
                    active
                      ? 'bg-[#16A36A]'
                      : 'border border-[#E2E8F0] dark:border-[#2B3A33]'
                  }`}
                >
                  {mode === 'dark' ? (
                    <Moon size={14} color={active ? '#FFFFFF' : palette.text} />
                  ) : mode === 'light' ? (
                    <Sun size={14} color={active ? '#FFFFFF' : palette.text} />
                  ) : null}
                  <AppText
                    variant="caption"
                    className={`capitalize ${active ? 'text-white font-semibold' : ''}`}
                  >
                    {mode}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </Card>

        <Card className="p-0 overflow-hidden">
          {[
            { label: 'Reminders', icon: CalendarClock, route: '/reminders' as const },
            { label: 'Notifications', icon: Bell, route: '/notifications' as const },
            { label: 'Categories', icon: Folder, route: '/categories' as const },
            { label: 'Account & Security Settings', icon: Settings, route: '/settings' as const },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <Pressable
                key={item.label}
                onPress={() => router.push(item.route)}
                className={`flex-row items-center justify-between px-4 py-4 ${
                  idx > 0 ? 'border-t border-[#F1F5F9] dark:border-[#22302A]' : ''
                }`}
              >
                <View className="flex-row items-center gap-3">
                  <Icon size={18} color={Colors.primary} />
                  <AppText variant="body">{item.label}</AppText>
                </View>
                <ChevronRight size={18} color={palette.textMuted} />
              </Pressable>
            );
          })}
        </Card>

        <Button
          label="Sign Out"
          variant="outline"
          icon={<LogOut size={18} color={palette.text} />}
          onPress={async () => {
            await signOut();
            router.replace('/(auth)/login');
          }}
        />

        <View className="items-center pt-2">
          <BrandLogo size={32} showWordmark subtitle="Personal Document Vault" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
