import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { router, useFocusEffect } from 'expo-router';
import {
  Bell,
  CalendarClock,
  Camera,
  FileText,
  FolderPlus,
  Plus,
  Search,
  Upload,
} from 'lucide-react-native';
import React, { useCallback, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AddDocumentSheet } from '../../components/AddDocumentSheet';
import { BrandLogo } from '../../components/BrandLogo';
import { DocumentCard } from '../../components/DocumentCard';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { DocumentSkeleton } from '../../components/ui/Skeleton';
import { AppText } from '../../components/ui/Text';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';
import {
  api,
  type Category,
  type DocumentSummary,
  type Reminder,
} from '../../services/api';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function HomeScreen() {
  const { user } = useAuth();
  const { palette } = useAppTheme();
  const sheetRef = useRef<BottomSheetModal>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({ total: 0, expiringSoon: 0, expired: 0 });
  const [recentDocs, setRecentDocs] = useState<DocumentSummary[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadDashboard = useCallback(async () => {
    try {
      const [statsRes, docsRes, catsRes, remRes, notifRes] = await Promise.all([
        api.documents.stats(),
        api.documents.list({ page: 1, pageSize: 5 }),
        api.categories.list(),
        api.reminders.list(true),
        api.notifications.list(),
      ]);
      setStats(statsRes);
      setRecentDocs(docsRes.data);
      setCategories(catsRes.data.slice(0, 6));
      setReminders(remRes.data.slice(0, 3));
      setUnreadCount(notifRes.data.filter((item) => !item.isRead).length);
    } catch {
      // Keep previous state on transient network error
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadDashboard();
    }, [loadDashboard]),
  );

  const firstName = user?.fullName?.split(' ')[0] ?? 'there';

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714]" edges={['top']}>
      <ScrollView
        contentContainerClassName="px-5 pt-3 pb-10"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadDashboard();
            }}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Header */}
        <View className="flex-row items-center justify-between gap-3 mb-5">
          <View className="flex-row items-center gap-3 flex-1">
            <BrandLogo size={42} />
            <View className="flex-1">
              <AppText variant="caption" muted numberOfLines={1}>
                {getGreeting()}
              </AppText>
              <AppText variant="title" className="text-2xl" numberOfLines={1}>
                {firstName}
              </AppText>
            </View>
          </View>
          <View className="flex-row items-center gap-2.5 shrink-0">
            <Pressable
              onPress={() => router.push('/notifications')}
              className="relative h-11 w-11 items-center justify-center rounded-2xl border border-[#E2E8F0] dark:border-[#2B3A33] bg-white dark:bg-[#1A2520]"
            >
              <Bell size={20} color={palette.text} />
              {unreadCount > 0 ? (
                <View className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-[#16A36A]" />
              ) : null}
            </Pressable>
            <Pressable
              onPress={() => sheetRef.current?.present()}
              className="h-11 w-11 items-center justify-center rounded-2xl bg-[#16A36A]"
            >
              <Plus size={22} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Search shortcut */}
        <Pressable
          onPress={() => router.push('/(tabs)/search')}
          className="mb-5 flex-row items-center gap-3 rounded-2xl border border-[#E2E8F0] dark:border-[#2B3A33] bg-white dark:bg-[#1A2520] px-4 py-3.5"
        >
          <Search size={18} color={palette.textMuted} />
          <AppText variant="body" muted className="flex-1 text-sm">
            Ask or search: &ldquo;passports expiring soon&rdquo;
          </AppText>
        </Pressable>

        {/* Stats row */}
        <View className="flex-row gap-3 mb-5">
          <Card
            className="flex-1 p-3.5"
            onPress={() => router.push('/(tabs)/documents')}
          >
            <AppText variant="caption" muted numberOfLines={1}>
              Documents
            </AppText>
            <AppText variant="title" className="mt-1 text-2xl">
              {stats.total}
            </AppText>
          </Card>
          <Card
            className="flex-1 p-3.5"
            onPress={() => router.push('/reminders')}
          >
            <AppText variant="caption" muted numberOfLines={1}>
              Expiring
            </AppText>
            <AppText variant="title" className="mt-1 text-2xl text-[#D97706]">
              {stats.expiringSoon}
            </AppText>
          </Card>
          <Card
            className="flex-1 p-3.5"
            onPress={() => router.push('/(tabs)/documents')}
          >
            <AppText variant="caption" muted numberOfLines={1}>
              Expired
            </AppText>
            <AppText variant="title" className="mt-1 text-2xl text-[#DC2626]">
              {stats.expired}
            </AppText>
          </Card>
        </View>

        {/* Quick actions */}
        <View className="flex-row gap-3 mb-6">
          <Pressable
            onPress={() => router.push('/documents/scan')}
            className="flex-1 min-h-[50px] flex-row items-center justify-center gap-2 rounded-2xl bg-[#16A36A] px-3 py-3.5"
          >
            <Camera size={18} color="#FFFFFF" />
            <AppText variant="label" className="text-white" numberOfLines={1}>
              Scan Doc
            </AppText>
          </Pressable>
          <Pressable
            onPress={() => router.push('/documents/upload')}
            className="flex-1 min-h-[50px] flex-row items-center justify-center gap-2 rounded-2xl bg-[#E9F7EF] dark:bg-[#163426] px-3 py-3.5"
          >
            <Upload size={18} color={Colors.primary} />
            <AppText variant="label" className="text-[#16A36A] dark:text-[#4ADE80]" numberOfLines={1}>
              Upload File
            </AppText>
          </Pressable>
        </View>

        {/* Categories */}
        <View className="flex-row items-center justify-between mb-3">
          <AppText variant="subtitle">Categories</AppText>
          <Pressable onPress={() => router.push('/categories')}>
            <AppText variant="label" className="text-[#16A36A]">
              Manage
            </AppText>
          </Pressable>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-5"
          contentContainerClassName="gap-2.5 py-1"
        >
          {categories.map((cat) => (
            <Pressable
              key={cat.id}
              onPress={() =>
                router.push({ pathname: '/(tabs)/documents', params: { categoryId: cat.id } })
              }
              className="flex-row items-center gap-2 rounded-2xl border border-[#E2E8F0] dark:border-[#2B3A33] bg-white dark:bg-[#1A2520] px-3.5 py-2.5"
            >
              <View
                style={{ backgroundColor: `${cat.color}20` }}
                className="h-7 w-7 items-center justify-center rounded-lg"
              >
                <FolderPlus size={14} color={cat.color} />
              </View>
              <AppText variant="label" numberOfLines={1}>
                {cat.name}
              </AppText>
            </Pressable>
          ))}
        </ScrollView>

        {/* Upcoming Reminders */}
        <View className="flex-row items-center justify-between mb-3">
          <AppText variant="subtitle">Upcoming Reminders</AppText>
          <Pressable onPress={() => router.push('/reminders')}>
            <AppText variant="label" className="text-[#16A36A]">
              See all
            </AppText>
          </Pressable>
        </View>
        {reminders.length > 0 ? (
          <View className="gap-2.5 mb-6">
            {reminders.map((rem) => (
              <Card
                key={rem.id}
                onPress={() => router.push(`/documents/${rem.documentId}`)}
                className="flex-row items-center justify-between p-3.5"
              >
                <View className="flex-row items-center gap-3 flex-1">
                  <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#FEF3C7] dark:bg-[#452A10]">
                    <CalendarClock size={18} color="#D97706" />
                  </View>
                  <View className="flex-1">
                    <AppText variant="label" numberOfLines={1}>
                      {rem.documentTitle}
                    </AppText>
                    <AppText variant="caption" muted>
                      {new Date(rem.reminderDate).toLocaleDateString()}
                    </AppText>
                  </View>
                </View>
                <AppText variant="caption" className="text-[#16A36A] font-medium">
                  View
                </AppText>
              </Card>
            ))}
          </View>
        ) : (
          <Card className="mb-6 flex-row items-center gap-3 p-4">
            <CalendarClock size={20} color={palette.textMuted} />
            <AppText variant="caption" muted className="flex-1">
              No upcoming reminders scheduled yet.
            </AppText>
          </Card>
        )}

        {/* Recent Documents */}
        <View className="flex-row items-center justify-between mb-3">
          <AppText variant="subtitle">Recent Documents</AppText>
          <Pressable onPress={() => router.push('/(tabs)/documents')}>
            <AppText variant="label" className="text-[#16A36A]">
              View vault
            </AppText>
          </Pressable>
        </View>

        {loading ? (
          <>
            <DocumentSkeleton />
            <DocumentSkeleton />
          </>
        ) : recentDocs.length === 0 ? (
          <EmptyState
            icon={<FileText size={26} color={Colors.primary} />}
            title="Your vault is empty"
            description="Scan an ID card, passport, or upload a PDF to extract key dates automatically."
            actionLabel="Add first document"
            onAction={() => sheetRef.current?.present()}
          />
        ) : (
          recentDocs.map((doc, idx) => (
            <DocumentCard
              key={doc.id}
              document={doc}
              index={idx}
              onPress={() => router.push(`/documents/${doc.id}`)}
            />
          ))
        )}
      </ScrollView>

      <AddDocumentSheet ref={sheetRef} />
    </SafeAreaView>
  );
}
