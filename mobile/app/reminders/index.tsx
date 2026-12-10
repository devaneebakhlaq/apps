import { router, useFocusEffect } from 'expo-router';
import { ArrowLeft, CalendarClock, Trash2 } from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import { EmptyState } from '../../components/ui/EmptyState';
import { GlassView } from '../../components/ui/GlassView';
import { IconBadge } from '../../components/ui/IconBadge';
import { AppText } from '../../components/ui/Text';
import { Colors } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { api, type Reminder } from '../../services/api';
import { safeGoBack } from '../../utils/navigation';

export default function RemindersScreen() {
  const { isDark } = useAppTheme();
  const accent = isDark ? Colors.primaryBright : Colors.primaryPressed;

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
    <SafeAreaView className="flex-1 bg-transparent">
      <View className="flex-row items-center justify-between px-5 py-3">
        <Pressable onPress={() => safeGoBack('/(tabs)/profile')} hitSlop={8}>
          <GlassView radius={14} contentStyle={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
            <ArrowLeft size={20} color={accent} />
          </GlassView>
        </Pressable>
        <AppText variant="heading">Reminders</AppText>
        <Chip
          label={upcomingOnly ? 'Upcoming' : 'All'}
          active={upcomingOnly}
          onPress={() => setUpcomingOnly((prev) => !prev)}
        />
      </View>

      <FlatList
        data={reminders}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 20, gap: 12 }}
        ListEmptyComponent={
          loading ? undefined : (
            <EmptyState
              icon={<CalendarClock size={28} color={Colors.status.expiring} />}
              title="No reminders yet"
              description="Open any document with an expiry date to schedule 30, 15, 7, or 1-day alerts."
            />
          )
        }
        renderItem={({ item, index }) => (
          <Card
            delay={index < 8 ? index * 60 : 0}
            useBlur={false}
            padding={14}
            onPress={() => router.push(`/documents/${item.documentId}`)}
          >
            <View className="flex-row items-center justify-between gap-3">
              <IconBadge
                icon={<CalendarClock size={19} color={Colors.status.expiring} />}
                tone="amber"
                size={42}
              />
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
                <Trash2 size={18} color={Colors.status.expired} />
              </Pressable>
            </View>
          </Card>
        )}
      />
    </SafeAreaView>
  );
}
