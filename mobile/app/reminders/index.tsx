import { router, useFocusEffect } from 'expo-router';
import { ArrowLeft, CalendarClock, Trash2 } from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { AppText } from '../../components/ui/Text';
import { Colors } from '../../constants/theme';
import { api, type Reminder } from '../../services/api';
import { safeGoBack } from '../../utils/navigation';

export default function RemindersScreen() {
  const [upcomingOnly, setUpcomingOnly] = useState(true);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.reminders.list(upcomingOnly);
      setReminders(res.data);
    } finally {
      setLoading(false);
    }
  }, [upcomingOnly]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714]">
      <View className="flex-row items-center justify-between px-5 py-3">
        <Pressable onPress={() => safeGoBack('/(tabs)/home')} hitSlop={8}>
          <ArrowLeft size={22} color={Colors.primary} />
        </Pressable>
        <AppText variant="heading">Reminders</AppText>
        <Pressable
          onPress={() => setUpcomingOnly((prev) => !prev)}
          className="rounded-full bg-[#E9F7EF] dark:bg-[#163426] px-3 py-1"
        >
          <AppText variant="caption" className="text-[#16A36A] font-semibold">
            {upcomingOnly ? 'Upcoming' : 'All'}
          </AppText>
        </Pressable>
      </View>

      <FlatList
        data={reminders}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 20, gap: 10 }}
        ListEmptyComponent={
          loading ? undefined : (
            <EmptyState
              icon={<CalendarClock size={26} color={Colors.primary} />}
              title="No reminders yet"
              description="Open any document with an expiry date to schedule 30, 15, 7, or 1-day alerts."
            />
          )
        }
        renderItem={({ item }) => (
          <Card onPress={() => router.push(`/documents/${item.documentId}`)}>
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1">
                <AppText variant="subtitle" numberOfLines={1}>
                  {item.documentTitle}
                </AppText>
                <AppText variant="caption" muted className="mt-0.5">
                  Alert: {new Date(item.reminderDate).toLocaleString()}
                </AppText>
              </View>
              <Badge
                label={item.status}
                tone={item.status === 'sent' ? 'valid' : 'expiring'}
              />
              <Pressable
                onPress={async () => {
                  await api.reminders.remove(item.id);
                  await load();
                }}
                hitSlop={8}
              >
                <Trash2 size={18} color="#DC2626" />
              </Pressable>
            </View>
          </Card>
        )}
      />
    </SafeAreaView>
  );
}
