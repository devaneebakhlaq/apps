import { BottomSheetModal } from '@gorhom/bottom-sheet';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import {
  Bell,
  CalendarClock,
  Camera,
  FileText,
  FolderPlus,
  Plus,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react-native';
import React, { useCallback, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AddDocumentSheet } from '../../components/AddDocumentSheet';
import { BrandLogo } from '../../components/BrandLogo';
import { DocumentCard } from '../../components/DocumentCard';
import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import { EmptyState } from '../../components/ui/EmptyState';
import { GlassView } from '../../components/ui/GlassView';
import { IconBadge } from '../../components/ui/IconBadge';
import { DocumentSkeleton } from '../../components/ui/Skeleton';
import { StatCard } from '../../components/ui/StatCard';
import { AppText } from '../../components/ui/Text';
import { Colors, Fonts, Gradients } from '../../constants/theme';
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
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const palette = isDark ? Colors.dark : Colors.light;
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
  const accentColor = isDark ? Colors.primaryBright : Colors.primaryPressed;

  return (
    <SafeAreaView className="flex-1 bg-transparent" edges={['top']}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 10,
          paddingBottom: 112 + insets.bottom,
        }}
        showsVerticalScrollIndicator={false}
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
        <View className="flex-row items-center justify-between gap-3 mb-6">
          <View className="flex-row items-center gap-3 flex-1">
            <BrandLogo size={48} />
            <View className="flex-1">
              <AppText variant="caption" muted numberOfLines={1}>
                {getGreeting()}
              </AppText>
              <AppText
                numberOfLines={1}
                style={{
                  fontFamily: Fonts.soraBold,
                  fontSize: 26,
                  lineHeight: 30,
                  letterSpacing: -0.6,
                  color: palette.text,
                }}
              >
                {firstName}
              </AppText>
            </View>
          </View>
          <View className="flex-row items-center gap-2.5 shrink-0">
            <Pressable
              accessibilityLabel="Notifications"
              onPress={() => {
                void Haptics.selectionAsync().catch(() => undefined);
                router.push('/notifications');
              }}
            >
              <GlassView
                radius={16}
                contentStyle={{
                  width: 46,
                  height: 46,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Bell size={20} color={palette.text} />
                {unreadCount > 0 ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: 10,
                      right: 11,
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: Colors.status.expired,
                    }}
                  />
                ) : null}
              </GlassView>
            </Pressable>

            <Pressable
              accessibilityLabel="Add document"
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
                sheetRef.current?.present();
              }}
              style={{
                width: 46,
                height: 46,
                borderRadius: 16,
                overflow: 'hidden',
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: Colors.primary,
                shadowOpacity: 0.4,
                shadowRadius: 16,
                shadowOffset: { width: 0, height: 4 },
                elevation: 6,
              }}
            >
              <LinearGradient
                colors={Gradients.primary}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Plus size={22} color="#04130D" strokeWidth={2.5} />
            </Pressable>
          </View>
        </View>

        {/* Search shortcut */}
        <Pressable
          onPress={() => {
            void Haptics.selectionAsync().catch(() => undefined);
            router.push('/(tabs)/search');
          }}
          className="mb-5"
        >
          <GlassView
            radius={20}
            contentStyle={{
              height: 54,
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 16,
              gap: 10,
            }}
          >
            <Search size={18} color={palette.textMuted} />
            <AppText variant="body" muted numberOfLines={1} className="flex-1 text-sm">
              Ask or search: &ldquo;passport expiring&rdquo;
            </AppText>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 9,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: isDark ? 'rgba(52,211,153,0.14)' : 'rgba(16,185,129,0.12)',
              }}
            >
              <Sparkles size={12} color={accentColor} />
              <AppText variant="caption" style={{ color: accentColor, fontFamily: Fonts.jakartaBold }}>
                AI
              </AppText>
            </View>
          </GlassView>
        </Pressable>

        {/* Stats row */}
        <View className="flex-row gap-3 mb-5">
          <StatCard
            label="Documents"
            value={stats.total}
            tone="neutral"
            delay={40}
            onPress={() => router.push('/(tabs)/documents')}
          />
          <StatCard
            label="Expiring"
            value={stats.expiringSoon}
            tone="amber"
            delay={100}
            onPress={() => router.push('/reminders')}
          />
          <StatCard
            label="Expired"
            value={stats.expired}
            tone="coral"
            delay={160}
            onPress={() => router.push('/(tabs)/documents')}
          />
        </View>

        {/* Quick actions */}
        <View className="flex-row gap-3 mb-6">
          <Pressable
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
              router.push('/documents/scan');
            }}
            style={{
              flex: 1,
              height: 58,
              borderRadius: 20,
              overflow: 'hidden',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              shadowColor: Colors.primary,
              shadowOpacity: 0.35,
              shadowRadius: 18,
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
            <Camera size={19} color="#04130D" />
            <AppText
              numberOfLines={1}
              style={{ fontFamily: Fonts.jakartaBold, fontSize: 15, color: '#04130D' }}
            >
              Scan Doc
            </AppText>
          </Pressable>

          <Pressable
            onPress={() => {
              void Haptics.selectionAsync().catch(() => undefined);
              router.push('/documents/upload');
            }}
            style={{ flex: 1 }}
          >
            <GlassView
              radius={20}
              contentStyle={{
                height: 58,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <Upload size={19} color={accentColor} />
              <AppText
                numberOfLines={1}
                style={{ fontFamily: Fonts.jakartaBold, fontSize: 15, color: accentColor }}
              >
                Upload File
              </AppText>
            </GlassView>
          </Pressable>
        </View>

        {/* Categories */}
        {categories.length > 0 ? (
          <View className="mb-6">
            <View className="flex-row items-center justify-between mb-3">
              <AppText variant="heading">Categories</AppText>
              <Pressable onPress={() => router.push('/categories')}>
                <AppText variant="label" style={{ color: accentColor }}>
                  Manage
                </AppText>
              </Pressable>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-2.5 py-0.5"
            >
              {categories.map((cat) => (
                <Chip
                  key={cat.id}
                  label={cat.name}
                  icon={<FolderPlus size={14} color={accentColor} />}
                  onPress={() =>
                    router.push({ pathname: '/(tabs)/documents', params: { categoryId: cat.id } })
                  }
                />
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* Upcoming Reminders */}
        <View className="flex-row items-center justify-between mb-3">
          <AppText variant="heading">Upcoming Reminders</AppText>
          <Pressable onPress={() => router.push('/reminders')}>
            <AppText variant="label" style={{ color: accentColor }}>
              See all
            </AppText>
          </Pressable>
        </View>
        {reminders.length > 0 ? (
          <View className="gap-3 mb-6">
            {reminders.map((rem, idx) => (
              <Card
                key={rem.id}
                delay={idx * 60}
                padding={14}
                onPress={() => router.push(`/documents/${rem.documentId}`)}
              >
                <View className="flex-row items-center justify-between gap-3">
                  <IconBadge
                    icon={<CalendarClock size={20} color={Colors.status.expiring} />}
                    tone="amber"
                    size={44}
                  />
                  <View className="flex-1">
                    <AppText variant="subtitle" numberOfLines={1}>
                      {rem.documentTitle}
                    </AppText>
                    <AppText variant="caption" muted>
                      {new Date(rem.reminderDate).toLocaleDateString()} · Reminder
                    </AppText>
                  </View>
                  <GlassView
                    radius={999}
                    useBlur={false}
                    contentStyle={{ paddingHorizontal: 14, paddingVertical: 6 }}
                  >
                    <AppText variant="caption" style={{ color: accentColor, fontFamily: Fonts.jakartaBold }}>
                      View
                    </AppText>
                  </GlassView>
                </View>
              </Card>
            ))}
          </View>
        ) : (
          <Card padding={16} containerStyle={{ marginBottom: 24 }}>
            <View className="flex-row items-center gap-3">
              <IconBadge
                icon={<CalendarClock size={20} color={Colors.status.expiring} />}
                tone="amber"
                size={42}
              />
              <AppText variant="caption" muted className="flex-1">
                No upcoming reminders scheduled yet.
              </AppText>
            </View>
          </Card>
        )}

        {/* Recent Documents */}
        <View className="flex-row items-center justify-between mb-3">
          <AppText variant="heading">Recent Documents</AppText>
          <Pressable onPress={() => router.push('/(tabs)/documents')}>
            <AppText variant="label" style={{ color: accentColor }}>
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
            icon={<FileText size={30} color={accentColor} />}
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
