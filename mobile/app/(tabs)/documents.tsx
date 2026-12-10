import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { FlashList } from '@shopify/flash-list';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { FolderOpen, Plus, Search, X } from 'lucide-react-native';
import React, { useCallback, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AddDocumentSheet } from '../../components/AddDocumentSheet';
import { DocumentCard } from '../../components/DocumentCard';
import { Chip } from '../../components/ui/Chip';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { DocumentSkeleton } from '../../components/ui/Skeleton';
import { Colors, formatBytes, Gradients } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { api, type Category, type DocumentSummary } from '../../services/api';

type ExpiryFilter = 'any' | 'expiring_soon' | 'expired' | 'valid';

const EXPIRY_FILTERS: Array<{ key: ExpiryFilter; label: string }> = [
  { key: 'any', label: 'All' },
  { key: 'expiring_soon', label: 'Expiring soon' },
  { key: 'expired', label: 'Expired' },
  { key: 'valid', label: 'Valid' },
];

export default function DocumentsVaultScreen() {
  const params = useLocalSearchParams<{ categoryId?: string }>();
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const palette = isDark ? Colors.dark : Colors.light;
  const sheetRef = useRef<BottomSheetModal>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState<string | undefined>(params.categoryId);
  const [expiryStatus, setExpiryStatus] = useState<ExpiryFilter>('any');
  const [categories, setCategories] = useState<Category[]>([]);
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [usage, setUsage] = useState<{ documents: number; bytes: number } | null>(null);

  const loadVault = useCallback(async () => {
    try {
      const [catsRes, docsRes, usageRes] = await Promise.all([
        api.categories.list(),
        api.documents.list({
          q: query.trim() || undefined,
          categoryId,
          expiryStatus,
          page: 1,
          pageSize: 50,
        }),
        api.users.storageUsage().catch(() => null),
      ]);
      setCategories(catsRes.data);
      setDocuments(docsRes.data);
      if (usageRes) setUsage(usageRes);
    } catch {
      // keep existing items on transient failure
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [query, categoryId, expiryStatus]);

  useFocusEffect(
    useCallback(() => {
      if (params.categoryId !== undefined) {
        setCategoryId(params.categoryId || undefined);
      }
      void loadVault();
    }, [loadVault, params.categoryId]),
  );

  const subtitle = usage
    ? `${usage.documents} document${usage.documents === 1 ? '' : 's'} · ${formatBytes(usage.bytes)}`
    : undefined;

  return (
    <SafeAreaView className="flex-1 bg-transparent" edges={['top']}>
      <View className="px-5 pt-3 pb-2">
        <ScreenHeader
          title="Vault"
          subtitle={subtitle}
          rightAction={
            <Pressable
              accessibilityLabel="Add document"
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
                sheetRef.current?.present();
              }}
              style={{
                width: 50,
                height: 50,
                borderRadius: 17,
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
          }
        />

        <Input
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => void loadVault()}
          placeholder="Search title, issuer, owner, or text..."
          returnKeyType="search"
          height={50}
          radius={18}
          containerClassName="mb-3"
          leftIcon={<Search size={18} color={palette.textMuted} />}
          rightSlot={
            query ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <X size={16} color={palette.textMuted} />
              </Pressable>
            ) : null
          }
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-2"
          contentContainerClassName="gap-2 py-0.5"
        >
          {EXPIRY_FILTERS.map((item) => (
            <Chip
              key={item.key}
              label={item.label}
              active={expiryStatus === item.key}
              onPress={() => setExpiryStatus(item.key)}
            />
          ))}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-1"
          contentContainerClassName="gap-2 py-0.5"
        >
          <Chip
            label="All categories"
            active={!categoryId}
            onPress={() => setCategoryId(undefined)}
          />
          {categories.map((cat) => {
            const active = categoryId === cat.id;
            return (
              <Chip
                key={cat.id}
                label={cat.name}
                active={active}
                onPress={() => setCategoryId(active ? undefined : cat.id)}
              />
            );
          })}
        </ScrollView>
      </View>

      <View className="flex-1 px-5">
        {loading ? (
          <View className="pt-2">
            <DocumentSkeleton />
            <DocumentSkeleton />
            <DocumentSkeleton />
          </View>
        ) : documents.length === 0 ? (
          <View className="pt-6">
            <EmptyState
              icon={<FolderOpen size={30} color={isDark ? Colors.primaryBright : Colors.primaryPressed} />}
              title="No matching documents"
              description="Try clearing a filter or scan a new document into your vault."
              actionLabel="Add document"
              onAction={() => sheetRef.current?.present()}
            />
          </View>
        ) : (
          <FlashList
            data={documents}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingTop: 6, paddingBottom: 112 + insets.bottom }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  void loadVault();
                }}
                tintColor={Colors.primary}
              />
            }
            renderItem={({ item, index }) => (
              <DocumentCard
                document={item}
                index={index}
                onPress={() => router.push(`/documents/${item.id}`)}
              />
            )}
          />
        )}
      </View>

      <AddDocumentSheet ref={sheetRef} />
    </SafeAreaView>
  );
}
