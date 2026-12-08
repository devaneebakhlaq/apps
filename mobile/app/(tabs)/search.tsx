import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { Search, Sparkles, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DocumentCard } from '../../components/DocumentCard';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DocumentSkeleton } from '../../components/ui/Skeleton';
import { AppText } from '../../components/ui/Text';
import { Colors } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { api, ApiError, type DocumentSummary } from '../../services/api';

const SUGGESTIONS = [
  'Documents expiring in 30 days',
  'Expired identity documents',
  'Tax or bank statements',
  'Insurance policies',
];

export default function SearchScreen() {
  const { palette } = useAppTheme();
  const [query, setQuery] = useState('');
  const [aiMode, setAiMode] = useState(true);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [results, setResults] = useState<DocumentSummary[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const runSearch = async (text?: string) => {
    const q = (text ?? query).trim();
    if (!q) return;
    if (text) setQuery(text);
    setLoading(true);
    setHasSearched(true);
    setNotice(null);
    try {
      if (aiMode) {
        try {
          const res = await api.ai.search(q);
          setResults(res.data);
          if (res.fallback) {
            setNotice('Showing keyword matches');
          }
          return;
        } catch (err) {
          if (err instanceof ApiError && err.code === 'AI_NOT_CONFIGURED') {
            setNotice('AI search unavailable; using full-text search');
          } else {
            throw err;
          }
        }
      }
      const res = await api.documents.list({ q, page: 1, pageSize: 30 });
      setResults(res.data);
    } catch (err) {
      setNotice(err instanceof ApiError ? err.message : 'Search failed');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714]" edges={['top']}>
      <View className="px-5 pt-3 pb-2 gap-3">
        <View className="flex-row items-center justify-between">
          <AppText variant="title" className="text-2xl">
            Smart Search
          </AppText>
          <Pressable
            onPress={() => setAiMode((prev) => !prev)}
            className={`flex-row items-center gap-1.5 rounded-full px-3 py-1.5 ${
              aiMode ? 'bg-[#E9F7EF] dark:bg-[#163426]' : 'bg-[#F1F5F9] dark:bg-[#22302A]'
            }`}
          >
            <Sparkles size={14} color={aiMode ? Colors.primary : palette.textMuted} />
            <AppText
              variant="caption"
              className={aiMode ? 'text-[#16A36A] font-semibold' : ''}
            >
              {aiMode ? 'AI Search On' : 'Keyword Only'}
            </AppText>
          </Pressable>
        </View>

        <View className="flex-row items-center rounded-2xl border border-[#E2E8F0] dark:border-[#2B3A33] bg-white dark:bg-[#1A2520] px-3.5 py-2.5">
          <Search size={18} color={palette.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => void runSearch()}
            placeholder="Ask naturally, e.g. passport expiring soon"
            placeholderTextColor={palette.textMuted}
            returnKeyType="search"
            className="ml-2.5 flex-1 text-base text-[#17221D] dark:text-[#F1F5F3]"
          />
          {query ? (
            <Pressable
              onPress={() => {
                setQuery('');
                setResults([]);
                setHasSearched(false);
                setNotice(null);
              }}
              hitSlop={8}
            >
              <X size={16} color={palette.textMuted} />
            </Pressable>
          ) : null}
        </View>

        {notice ? <Badge label={notice} tone="neutral" /> : null}
      </View>

      <View className="flex-1 px-5">
        {loading ? (
          <View className="pt-2">
            <DocumentSkeleton />
            <DocumentSkeleton />
          </View>
        ) : !hasSearched ? (
          <View className="pt-4 gap-2.5">
            <AppText variant="label" muted>
              Try asking
            </AppText>
            {SUGGESTIONS.map((item) => (
              <Pressable
                key={item}
                onPress={() => void runSearch(item)}
                className="rounded-2xl border border-[#E2E8F0] dark:border-[#2B3A33] bg-white dark:bg-[#1A2520] px-4 py-3"
              >
                <AppText variant="body">{item}</AppText>
              </Pressable>
            ))}
          </View>
        ) : results.length === 0 ? (
          <View className="pt-6">
            <EmptyState
              icon={<Search size={26} color={Colors.primary} />}
              title="No documents matched"
              description="Try different keywords or switch between AI and keyword search."
            />
          </View>
        ) : (
          <FlashList
            data={results}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingTop: 6, paddingBottom: 28 }}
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
    </SafeAreaView>
  );
}
