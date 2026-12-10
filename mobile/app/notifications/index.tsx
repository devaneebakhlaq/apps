import { router, useFocusEffect } from 'expo-router';
import { AlertCircle, ArrowLeft, Bell, CalendarClock, Check, CheckCircle2 } from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { GlassView } from '../../components/ui/GlassView';
import { IconBadge, type IconTone } from '../../components/ui/IconBadge';
import { AppText } from '../../components/ui/Text';
import { Colors } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { api, type AppNotification } from '../../services/api';
import { safeGoBack } from '../../utils/navigation';

function notificationMeta(type: string, accent: string): { tone: IconTone; icon: React.ReactNode } {
  if (type === 'processing_complete') {
    return { tone: 'emerald', icon: <CheckCircle2 size={20} color={accent} /> };
  }
  if (type === 'processing_failed') {
    return { tone: 'coral', icon: <AlertCircle size={20} color={Colors.status.expired} /> };
  }
  if (type === 'expiry') {
    return { tone: 'amber', icon: <CalendarClock size={20} color={Colors.status.expiring} /> };
  }
  return { tone: 'emerald', icon: <Bell size={20} color={accent} /> };
}

export default function NotificationsScreen() {
  const { isDark } = useAppTheme();
  const accent = isDark ? Colors.primaryBright : Colors.primaryPressed;

  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.notifications.list();
      setItems(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const markRead = async (id: string) => {
    await api.notifications.markRead(id);
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, isRead: true } : item)));
  };

  const handlePress = (item: AppNotification) => {
    if (!item.isRead) void markRead(item.id);
    if (item.type === 'processing_complete' || item.type === 'processing_failed') {
      router.push('/(tabs)/documents');
    } else if (item.type === 'expiry') {
      router.push('/reminders');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-transparent">
      <View className="flex-row items-center gap-3 px-5 py-3">
        <Pressable onPress={() => safeGoBack('/(tabs)/home')} hitSlop={8}>
          <GlassView radius={14} contentStyle={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
            <ArrowLeft size={20} color={accent} />
          </GlassView>
        </Pressable>
        <AppText variant="heading">Notifications</AppText>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 20, gap: 12 }}
        ListEmptyComponent={
          loading ? undefined : (
            <EmptyState
              icon={<Bell size={28} color={accent} />}
              title="All caught up"
              description="Expiry alerts and document extraction updates will appear here."
            />
          )
        }
        renderItem={({ item, index }) => {
          const meta = notificationMeta(item.type, accent);
          return (
            <Card
              delay={index < 8 ? index * 60 : 0}
              useBlur={false}
              padding={14}
              borderColor={item.isRead ? undefined : 'rgba(52,211,153,0.42)'}
              onPress={() => handlePress(item)}
            >
              <View className="flex-row items-start justify-between gap-3">
                <IconBadge icon={meta.icon} tone={meta.tone} size={42} />
                <View className="flex-1">
                  <AppText variant="subtitle">{item.title}</AppText>
                  <AppText variant="caption" muted className="mt-1">
                    {item.message}
                  </AppText>
                  <AppText variant="caption" faint className="mt-1.5 text-[11px]">
                    {new Date(item.createdAt).toLocaleString()}
                  </AppText>
                </View>
                {!item.isRead ? (
                  <Pressable
                    onPress={() => void markRead(item.id)}
                    className="h-8 w-8 items-center justify-center rounded-full bg-[#10B981]"
                  >
                    <Check size={15} color="#04130D" />
                  </Pressable>
                ) : null}
              </View>
            </Card>
          );
        }}
      />
    </SafeAreaView>
  );
}
