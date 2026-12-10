import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import {
  Bell,
  CalendarClock,
  ChevronRight,
  Folder,
  HardDrive,
  LogOut,
  Monitor,
  Moon,
  Settings,
  Sun,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandLogo } from '../../components/BrandLogo';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { GlassView } from '../../components/ui/GlassView';
import { IconBadge } from '../../components/ui/IconBadge';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { AppText } from '../../components/ui/Text';
import { Colors, Fonts, formatBytes, Gradients } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';

const MODES = [
  { key: 'system', label: 'System', Icon: Monitor },
  { key: 'light', label: 'Light', Icon: Sun },
  { key: 'dark', label: 'Dark', Icon: Moon },
] as const;

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const { themeMode, setThemeMode, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const palette = isDark ? Colors.dark : Colors.light;
  const accentColor = isDark ? Colors.primaryBright : Colors.primaryPressed;

  const [usage, setUsage] = useState({ documents: 0, bytes: 0 });
  const [trackWidth, setTrackWidth] = useState(0);
  const segIndex = useSharedValue(MODES.findIndex((m) => m.key === themeMode));
  const storageBarWidth = useSharedValue(0);

  useFocusEffect(
    useCallback(() => {
      void api.users
        .storageUsage()
        .then((res) => {
          setUsage(res);
          const ratio = Math.min(1, Math.max(0.08, res.bytes / (25 * 1024 * 1024)));
          storageBarWidth.value = withTiming(ratio * 100, { duration: 700 });
        })
        .catch(() => undefined);
    }, [storageBarWidth]),
  );

  useEffect(() => {
    const idx = MODES.findIndex((m) => m.key === themeMode);
    if (idx >= 0) {
      segIndex.value = withSpring(idx, { damping: 18, stiffness: 220 });
    }
  }, [segIndex, themeMode]);

  const segW = trackWidth > 0 ? trackWidth / 3 : 0;
  const sliderStyle = useAnimatedStyle(() => ({
    width: segW,
    transform: [{ translateX: segIndex.value * segW }],
    opacity: segW > 0 ? 1 : 0,
  }));

  const barStyle = useAnimatedStyle(() => ({
    width: `${storageBarWidth.value}%`,
  }));

  const initials = (user?.fullName ?? 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <SafeAreaView className="flex-1 bg-transparent" edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 112 + insets.bottom,
          gap: 14,
        }}
      >
        <ScreenHeader title="Profile" />

        {/* User Card */}
        <Card radius={26} padding={18} delay={40}>
          <View className="flex-row items-center gap-4">
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 22,
                overflow: 'hidden',
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: Colors.primary,
                shadowOpacity: 0.4,
                shadowRadius: 16,
                shadowOffset: { width: 0, height: 6 },
                elevation: 6,
              }}
            >
              <LinearGradient
                colors={Gradients.primary}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <AppText style={{ fontFamily: Fonts.soraBold, fontSize: 24, color: '#04130D' }}>
                {initials}
              </AppText>
            </View>
            <View className="flex-1">
              <AppText style={{ fontFamily: Fonts.soraBold, fontSize: 20, color: palette.text }} numberOfLines={1}>
                {user?.fullName}
              </AppText>
              <AppText variant="caption" muted numberOfLines={1}>
                {user?.email}
              </AppText>
              <AppText variant="caption" faint className="mt-0.5">
                {user?.timezone ?? 'UTC'}
              </AppText>
            </View>
          </View>
        </Card>

        {/* Storage */}
        <Card radius={24} padding={16} delay={100}>
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <HardDrive size={18} color={accentColor} />
              <AppText variant="subtitle">Vault Storage</AppText>
            </View>
            <AppText style={{ fontFamily: Fonts.soraBold, fontSize: 16, color: accentColor }}>
              {formatBytes(usage.bytes)}
            </AppText>
          </View>
          <View
            style={{
              height: 8,
              borderRadius: 999,
              overflow: 'hidden',
              backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(11,31,23,0.08)',
              marginBottom: 8,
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
          <AppText variant="caption" muted>
            {usage.documents} document{usage.documents === 1 ? '' : 's'} stored privately
          </AppText>
        </Card>

        {/* Appearance Segmented Control */}
        <Card radius={24} padding={16} delay={160}>
          <AppText variant="subtitle" className="mb-3">
            Appearance
          </AppText>
          <View
            style={{
              borderRadius: 16,
              padding: 4,
              backgroundColor: isDark ? 'rgba(0,0,0,0.34)' : 'rgba(11,31,23,0.06)',
              borderWidth: 1,
              borderColor: palette.border,
            }}
          >
            <View
              onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
              style={{ flexDirection: 'row', alignItems: 'center', height: 42 }}
            >
              <Animated.View
                pointerEvents="none"
                style={[
                  {
                    position: 'absolute',
                    height: 42,
                    borderRadius: 12,
                    overflow: 'hidden',
                  },
                  sliderStyle,
                ]}
              >
                <LinearGradient
                  colors={Gradients.primary}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
              </Animated.View>

              {MODES.map((m) => {
                const active = themeMode === m.key;
                const Icon = m.Icon;
                const textColor = active ? '#04130D' : palette.text;
                return (
                  <Pressable
                    key={m.key}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => undefined);
                      void setThemeMode(m.key);
                    }}
                    style={{
                      flex: 1,
                      height: '100%',
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                    }}
                  >
                    <Icon size={15} color={textColor} />
                    <AppText
                      style={{
                        fontFamily: Fonts.jakartaSemiBold,
                        fontSize: 13,
                        color: textColor,
                      }}
                    >
                      {m.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Card>

        {/* Menu */}
        <GlassView radius={24} padding={0} style={{ marginBottom: 4 }}>
          {[
            { label: 'Reminders', icon: CalendarClock, route: '/reminders' as const },
            { label: 'Notifications', icon: Bell, route: '/notifications' as const },
            { label: 'Categories', icon: Folder, route: '/categories' as const },
            { label: 'Account & Security', icon: Settings, route: '/settings' as const },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <Pressable
                key={item.label}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => undefined);
                  router.push(item.route);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 16,
                  paddingVertical: 14,
                  borderTopWidth: idx > 0 ? 1 : 0,
                  borderTopColor: palette.border,
                }}
              >
                <View className="flex-row items-center gap-3">
                  <IconBadge icon={<Icon size={18} color={accentColor} />} size={38} />
                  <AppText variant="subtitle" className="text-[15px]">
                    {item.label}
                  </AppText>
                </View>
                <ChevronRight size={18} color={palette.textFaint} />
              </Pressable>
            );
          })}
        </GlassView>

        <Button
          label="Sign Out"
          variant="danger"
          icon={<LogOut size={18} color={Colors.status.expired} />}
          onPress={async () => {
            await signOut();
            router.replace('/(auth)/login');
          }}
        />

        <View className="items-center pt-3 opacity-75">
          <BrandLogo size={32} showWordmark subtitle="Personal Document Vault" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
