import { router, useFocusEffect } from 'expo-router';
import { ArrowLeft, Bell, Check } from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { AppText } from '../../components/ui/Text';
import { Colors } from '../../constants/theme';
import { api, type AppNotification } from '../../services/api';
import { safeGoBack } from '../../utils/navigation';

export default function NotificationsScreen() {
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

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714]">
      <View className="flex-row items-center gap-3 px-5 py-3">
        <Pressable onPress={() => safeGoBack('/(tabs)/home')} hitSlop={8}>
          <ArrowLeft size={22} color={Colors.primary} />
        </Pressable>
        <AppText variant="heading">Notifications</AppText>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 20, gap: 10 }}
        ListEmptyComponent={
          loading ? undefined : (
            <EmptyState
              icon={<Bell size={26} color={Colors.primary} />}
              title="All caught up"
              description="Expiry alerts and system updates will appear here."
            />
          )
        }
        renderItem={({ item }) => (
          <Card
            className={
              item.isRead
                ? 'bg-white dark:bg-[#1A2520]'
                : 'border-[#16A36A] bg-[#E9F7EF] dark:bg-[#163426]'
            }
          >
            <View className="flex-row items-start justify-between gap-3">
              <View className="flex-1">
                <AppText variant="subtitle">{item.title}</AppText>
                <AppText variant="caption" muted className="mt-1">
                  {item.message}
                </AppText>
                <AppText variant="caption" muted className="mt-1.5 text-[11px]">
                  {new Date(item.createdAt).toLocaleString()}
                </AppText>
              </View>
              {!item.isRead ? (
                <Pressable
                  onPress={() => void markRead(item.id)}
                  className="h-8 w-8 items-center justify-center rounded-full bg-[#16A36A]"
                >
                  <Check size={15} color="#FFFFFF" />
                </Pressable>
              ) : null}
            </View>
          </Card>
        )}
      />
    </SafeAreaView>
  );
}
