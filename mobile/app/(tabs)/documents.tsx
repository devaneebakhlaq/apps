import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { FlashList } from '@shopify/flash-list';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { FolderOpen, Plus, Search, X } from 'lucide-react-native';
import React, { useCallback, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AddDocumentSheet } from '../../components/AddDocumentSheet';
import { DocumentCard } from '../../components/DocumentCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { DocumentSkeleton } from '../../components/ui/Skeleton';
import { AppText } from '../../components/ui/Text';
import { Colors } from '../../constants/theme';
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
  const { palette } = useAppTheme();
  const sheetRef = useRef<BottomSheetModal>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState<string | undefined>(params.categoryId);
  const [expiryStatus, setExpiryStatus] = useState<ExpiryFilter>('any');
  const [categories, setCategories] = useState<Category[]>([]);
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);

  const loadVault = useCallback(async () => {
    try {
      const [catsRes, docsRes] = await Promise.all([
        api.categories.list(),
        api.documents.list({
          q: query.trim() || undefined,
          categoryId,
          expiryStatus,
          page: 1,
          pageSize: 50,
        }),
      ]);
      setCategories(catsRes.data);
      setDocuments(docsRes.data);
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

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714]" edges={['top']}>
      <View className="px-5 pt-3 pb-2">
        <View className="flex-row items-center justify-between mb-3">
          <AppText variant="title" className="text-2xl">
            Document Vault
          </AppText>
          <Pressable
            onPress={() => sheetRef.current?.present()}
            className="h-10 w-10 items-center justify-center rounded-2xl bg-[#16A36A]"
          >
            <Plus size={20} color="#FFFFFF" />
          </Pressable>
        </View>

        <View className="flex-row items-center rounded-2xl border border-[#E2E8F0] dark:border-[#2B3A33] bg-white dark:bg-[#1A2520] px-3.5 py-2.5 mb-3">
          <Search size={18} color={palette.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => void loadVault()}
            placeholder="Search title, issuer, owner, or text..."
            placeholderTextColor={palette.textMuted}
            returnKeyType="search"
            className="ml-2.5 flex-1 text-base text-[#17221D] dark:text-[#F1F5F3]"
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <X size={16} color={palette.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-1.5"
          contentContainerClassName="gap-2 py-1"
        >
          {EXPIRY_FILTERS.map((item) => {
            const active = expiryStatus === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setExpiryStatus(item.key)}
                className={`rounded-full px-3.5 py-1.5 ${
                  active
                    ? 'bg-[#16A36A]'
                    : 'border border-[#E2E8F0] dark:border-[#2B3A33] bg-white dark:bg-[#1A2520]'
                }`}
              >
                <AppText
                  variant="caption"
                  className={active ? 'text-white font-semibold' : 'font-medium'}
                >
                  {item.label}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-2 pt-1 pb-2"
        >
          <Pressable
            onPress={() => setCategoryId(undefined)}
            className={`rounded-full px-3 py-1 ${
              !categoryId
                ? 'bg-[#E9F7EF] dark:bg-[#163426]'
                : 'bg-transparent border border-[#E2E8F0] dark:border-[#2B3A33]'
            }`}
          >
            <AppText
              variant="caption"
              className={!categoryId ? 'text-[#16A36A] font-semibold' : ''}
            >
              All categories
            </AppText>
          </Pressable>
          {categories.map((cat) => {
            const active = categoryId === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setCategoryId(active ? undefined : cat.id)}
                className={`rounded-full px-3 py-1 ${
                  active
                    ? 'bg-[#E9F7EF] dark:bg-[#163426]'
                    : 'bg-transparent border border-[#E2E8F0] dark:border-[#2B3A33]'
                }`}
              >
                <AppText
                  variant="caption"
                  className={active ? 'text-[#16A36A] font-semibold' : ''}
                >
                  {cat.name}
                </AppText>
              </Pressable>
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
              icon={<FolderOpen size={26} color={Colors.primary} />}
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
            contentContainerStyle={{ paddingTop: 6, paddingBottom: 28 }}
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
