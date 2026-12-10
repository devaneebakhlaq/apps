import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import {
  AlertCircle,
  ChevronRight,
  Clock,
  FileText,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { DocumentCard } from '../../components/DocumentCard';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import { EmptyState } from '../../components/ui/EmptyState';
import { GlassView } from '../../components/ui/GlassView';
import { IconBadge, type IconTone } from '../../components/ui/IconBadge';
import { Input } from '../../components/ui/Input';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { DocumentSkeleton } from '../../components/ui/Skeleton';
import { AppText } from '../../components/ui/Text';
import { Colors } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { api, ApiError, type DocumentSummary } from '../../services/api';

const SUGGESTIONS: Array<{
  text: string;
  tone: IconTone;
  renderIcon: (color: string) => React.ReactNode;
}> = [
  {
    text: 'Documents expiring in 30 days',
    tone: 'amber',
    renderIcon: (c) => <Clock size={20} color={c} />,
  },
  {
    text: 'Expired identity documents',
    tone: 'coral',
    renderIcon: (c) => <AlertCircle size={20} color={c} />,
  },
  {
    text: 'Tax or bank statements',
    tone: 'sky',
    renderIcon: (c) => <FileText size={20} color={c} />,
  },
  {
    text: 'Insurance policies',
    tone: 'emerald',
    renderIcon: (c) => <ShieldCheck size={20} color={c} />,
  },
];

export default function SearchScreen() {
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const palette = isDark ? Colors.dark : Colors.light;
  const accentColor = isDark ? Colors.primaryBright : Colors.primaryPressed;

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
    <SafeAreaView className="flex-1 bg-transparent" edges={['top']}>
      <View className="px-5 pt-3 pb-2 gap-3">
        <ScreenHeader
          title="Smart Search"
          rightAction={
            <Chip
              label={aiMode ? 'AI On' : 'Keyword'}
              active={aiMode}
              icon={<Sparkles size={14} color={aiMode ? '#04130D' : palette.textMuted} />}
              onPress={() => setAiMode((prev) => !prev)}
            />
          }
        />

        <Input
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => void runSearch()}
          placeholder="Ask naturally, e.g. passport expiring soon"
          returnKeyType="search"
          height={58}
          radius={20}
          leftIcon={<Search size={19} color={palette.textMuted} />}
          rightSlot={
            query ? (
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
            ) : null
          }
        />

        {notice ? <Badge label={notice} tone="neutral" /> : null}
      </View>

      <View className="flex-1 px-5">
        {loading ? (
          <View className="pt-2">
            <DocumentSkeleton />
            <DocumentSkeleton />
          </View>
        ) : !hasSearched ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingTop: 10,
              paddingBottom: 112 + insets.bottom,
              gap: 12,
            }}
          >
            <AppText variant="section">Try Asking</AppText>
            {SUGGESTIONS.map((item, idx) => {
              const toneColor =
                item.tone === 'amber'
                  ? Colors.status.expiring
                  : item.tone === 'coral'
                    ? Colors.status.expired
                    : item.tone === 'sky'
                      ? Colors.status.processing
                      : accentColor;
              return (
                <Card
                  key={item.text}
                  delay={idx * 60}
                  radius={20}
                  padding={14}
                  onPress={() => void runSearch(item.text)}
                >
                  <View className="flex-row items-center gap-3">
                    <IconBadge icon={item.renderIcon(toneColor)} tone={item.tone} size={42} />
                    <AppText variant="subtitle" className="flex-1 text-[15px]">
                      {item.text}
                    </AppText>
                    <ChevronRight size={18} color={palette.textFaint} />
                  </View>
                </Card>
              );
            })}

            <GlassView
              radius={20}
              padding={16}
              useBlur={false}
              borderColor={isDark ? 'rgba(255,255,255,0.14)' : 'rgba(11,31,23,0.14)'}
              contentStyle={{ borderStyle: 'dashed', marginTop: 6 }}
            >
              <AppText variant="caption" muted className="text-center leading-5">
                AI search reads the text inside your scanned documents, not just titles.
              </AppText>
            </GlassView>
          </ScrollView>
        ) : results.length === 0 ? (
          <View className="pt-6">
            <EmptyState
              icon={<Search size={28} color={accentColor} />}
              title="No documents matched"
              description="Try different keywords or switch between AI and keyword search."
            />
          </View>
        ) : (
          <FlashList
            data={results}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingTop: 6, paddingBottom: 112 + insets.bottom }}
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
