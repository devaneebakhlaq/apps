import { File, Paths } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import {
  ArrowLeft,
  BellPlus,
  Edit3,
  ExternalLink,
  FileText,
  RefreshCw,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import { Alert, Image, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import { GlassView } from '../../components/ui/GlassView';
import { IconBadge } from '../../components/ui/IconBadge';
import { SkeletonBox } from '../../components/ui/Skeleton';
import { AppText } from '../../components/ui/Text';
import { Colors, formatBytes, getExpiryBadge } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { api, ApiError, type DocumentDetail, type Reminder } from '../../services/api';
import { safeGoBack } from '../../utils/navigation';

const PRESETS: Array<{ key: '30_days' | '15_days' | '7_days' | '1_day' | 'on_date'; label: string }> = [
  { key: '30_days', label: '30d before' },
  { key: '15_days', label: '15d before' },
  { key: '7_days', label: '7d before' },
  { key: '1_day', label: '1d before' },
  { key: 'on_date', label: 'On expiry' },
];

export default function DocumentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isDark } = useAppTheme();
  const { showToast } = useToast();
  const palette = isDark ? Colors.dark : Colors.light;
  const accent = isDark ? Colors.primaryBright : Colors.primaryPressed;

  const [doc, setDoc] = useState<DocumentDetail | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const [docRes, dlRes, remRes] = await Promise.all([
        api.documents.get(id),
        api.documents.downloadUrl(id),
        api.reminders.list(false),
      ]);
      setDoc(docRes.document);
      setPreviewUrl(dlRes.url);
      setReminders(remRes.data.filter((r) => r.documentId === id));
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load document');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const handleRetry = async () => {
    if (!doc) return;
    setBusy('retry');
    try {
      await api.documents.retry(doc.id);
      setTimeout(() => void load(), 2500);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Retry failed');
    } finally {
      setBusy(null);
    }
  };

  const handleSummary = async () => {
    if (!doc) return;
    setBusy('summary');
    try {
      const { summary } = await api.documents.regenerateSummary(doc.id);
      setDoc((prev) => (prev ? { ...prev, aiSummary: summary } : prev));
      showToast({ title: 'Summary updated', message: 'AI summary regenerated.', tone: 'emerald' });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not regenerate summary');
    } finally {
      setBusy(null);
    }
  };

  const handleAddPreset = async (preset: '30_days' | '15_days' | '7_days' | '1_day' | 'on_date') => {
    if (!doc) return;
    setBusy(preset);
    try {
      await api.reminders.createPresets(doc.id, [preset]);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add reminder');
    } finally {
      setBusy(null);
    }
  };

  const handleShare = async () => {
    if (!doc || !previewUrl) return;
    setBusy('share');
    try {
      if (Platform.OS === 'web') {
        await Linking.openURL(previewUrl);
        return;
      }
      const safeName = doc.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
      const downloaded = await File.downloadFileAsync(
        previewUrl,
        new File(Paths.cache, safeName),
        { idempotent: true },
      );
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(downloaded.uri, { mimeType: doc.mimeType });
      }
    } catch {
      setError('Could not share document');
    } finally {
      setBusy(null);
    }
  };

  const confirmDelete = () => {
    if (!doc) return;
    if (Platform.OS === 'web') {
      void api.documents.remove(doc.id).then(() => router.replace('/(tabs)/documents'));
      return;
    }
    Alert.alert('Delete document', 'This removes the document and its stored file permanently.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await api.documents.remove(doc.id);
          router.replace('/(tabs)/documents');
        },
      },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-transparent px-5 pt-4 gap-4">
        <SkeletonBox className="h-8 w-40" />
        <SkeletonBox className="h-56 w-full" />
        <SkeletonBox className="h-32 w-full" />
      </SafeAreaView>
    );
  }

  if (!doc) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-transparent px-6 gap-4">
        <AppText variant="heading">{error ?? 'Document not found'}</AppText>
        <Button label="Go Back" onPress={() => safeGoBack('/(tabs)/documents')} />
      </SafeAreaView>
    );
  }

  const expiry = getExpiryBadge(doc.expiryDate);
  const isImage = doc.mimeType.startsWith('image/');

  return (
    <SafeAreaView className="flex-1 bg-transparent">
      <View className="flex-row items-center justify-between px-5 py-3">
        <Pressable onPress={() => safeGoBack('/(tabs)/documents')} hitSlop={8}>
          <GlassView radius={14} contentStyle={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
            <ArrowLeft size={20} color={accent} />
          </GlassView>
        </Pressable>
        <View className="flex-row items-center gap-2.5">
          <Pressable onPress={() => void handleShare()} hitSlop={8}>
            <GlassView radius={14} contentStyle={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
              <Share2 size={18} color={accent} />
            </GlassView>
          </Pressable>
          <Pressable onPress={() => router.push(`/documents/edit/${doc.id}`)} hitSlop={8}>
            <GlassView radius={14} contentStyle={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
              <Edit3 size={18} color={accent} />
            </GlassView>
          </Pressable>
          <Pressable onPress={confirmDelete} hitSlop={8}>
            <GlassView radius={14} borderColor="rgba(251,113,133,0.35)" contentStyle={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
              <Trash2 size={18} color={Colors.status.expired} />
            </GlassView>
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerClassName="px-5 pb-12 gap-4">
        <View>
          <AppText variant="title">{doc.title}</AppText>
          <View className="mt-2.5 flex-row flex-wrap items-center gap-2">
            <Badge label={expiry.label} tone={expiry.tone} />
            <Badge label={formatBytes(doc.fileSize)} tone="neutral" />
            {doc.processingStatus === 'processing' ? (
              <Badge label="Processing AI" tone="processing" />
            ) : null}
          </View>
        </View>

        {error ? (
          <View className="rounded-2xl border border-[#FB7185]/40 bg-[#FB7185]/15 p-3">
            <AppText variant="caption" style={{ color: Colors.status.expired }}>
              {error}
            </AppText>
          </View>
        ) : null}

        {doc.processingStatus === 'failed' ? (
          <Card borderColor="rgba(251,113,133,0.4)">
            <View className="gap-3">
              <AppText variant="subtitle" style={{ color: Colors.status.expired }}>
                AI extraction failed
              </AppText>
              <AppText variant="caption" muted>
                {doc.processingError ?? 'The document could not be analyzed.'}
              </AppText>
              <Button
                label="Retry Extraction"
                loading={busy === 'retry'}
                onPress={() => void handleRetry()}
                icon={<RefreshCw size={16} color="#04130D" />}
              />
            </View>
          </Card>
        ) : null}

        {doc.processingStatus === 'completed' && !doc.extractionConfirmed ? (
          <Card borderColor="rgba(52,211,153,0.4)">
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1">
                <AppText variant="subtitle" style={{ color: accent }}>
                  Review extracted fields
                </AppText>
                <AppText variant="caption" muted>
                  Confirm or adjust AI-detected dates and numbers.
                </AppText>
              </View>
              <Chip label="Review" active onPress={() => router.push(`/documents/edit/${doc.id}`)} />
            </View>
          </Card>
        ) : null}

        {/* File Preview */}
        <GlassView radius={24} padding={12}>
          {isImage && previewUrl ? (
            <Image
              source={{ uri: previewUrl }}
              className="h-64 w-full rounded-2xl bg-black/10"
              resizeMode="contain"
            />
          ) : (
            <View className="items-center py-6 gap-3">
              <IconBadge icon={<FileText size={28} color={accent} />} size={60} glow />
              <AppText variant="subtitle" numberOfLines={1}>
                {doc.fileName}
              </AppText>
              {previewUrl ? (
                <Button
                  label="Open Authorized File"
                  variant="secondary"
                  icon={<ExternalLink size={16} color={accent} />}
                  onPress={() => void Linking.openURL(previewUrl)}
                />
              ) : null}
            </View>
          )}
        </GlassView>

        {/* AI Summary */}
        <Card>
          <View className="gap-2.5">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5">
                <Sparkles size={16} color={accent} />
                <AppText variant="subtitle">AI Summary</AppText>
              </View>
              <Pressable onPress={() => void handleSummary()} disabled={busy === 'summary'}>
                <AppText variant="caption" style={{ color: accent }}>
                  {busy === 'summary' ? 'Refreshing...' : 'Regenerate'}
                </AppText>
              </Pressable>
            </View>
            <AppText variant="body" muted>
              {doc.aiSummary ?? doc.description ?? 'No summary generated yet.'}
            </AppText>
          </View>
        </Card>

        {/* Extracted Fields */}
        <Card>
          <View className="gap-3">
            <AppText variant="subtitle">Document Details</AppText>
            {[
              ['Type', doc.documentType],
              ['Owner', doc.ownerName],
              ['Issuing Authority', doc.issuingAuthority],
              ['Reference Number', doc.referenceNumber],
              ['Issue Date', doc.issueDate],
              ['Expiry Date', doc.expiryDate],
              ['Notes', doc.notes],
            ].map(([label, val]) =>
              val ? (
                <View
                  key={label}
                  style={{ borderBottomWidth: 1, borderBottomColor: palette.border, paddingBottom: 8 }}
                  className="flex-row justify-between gap-4"
                >
                  <AppText variant="caption" muted>
                    {label}
                  </AppText>
                  <AppText variant="label" className="text-right flex-1">
                    {val}
                  </AppText>
                </View>
              ) : null,
            )}
          </View>
        </Card>

        {doc.keyInformation.length > 0 ? (
          <Card>
            <View className="gap-2">
              <AppText variant="subtitle">Key Information</AppText>
              {doc.keyInformation.map((item, idx) => (
                <AppText key={`${idx}-${item}`} variant="caption" muted>
                  • {item}
                </AppText>
              ))}
            </View>
          </Card>
        ) : null}

        {/* Reminders */}
        <Card>
          <View className="gap-3">
            <View className="flex-row items-center gap-2">
              <BellPlus size={18} color={accent} />
              <AppText variant="subtitle">Expiry Reminders</AppText>
            </View>
            {doc.expiryDate ? (
              <View className="flex-row flex-wrap gap-2">
                {PRESETS.map((preset) => (
                  <Chip
                    key={preset.key}
                    label={`+ ${preset.label}`}
                    onPress={() => void handleAddPreset(preset.key)}
                  />
                ))}
              </View>
            ) : (
              <AppText variant="caption" muted>
                Add an expiry date in Edit to enable reminder presets.
              </AppText>
            )}
            {reminders.map((rem) => (
              <GlassView key={rem.id} radius={14} padding={10} useBlur={false}>
                <View className="flex-row items-center justify-between gap-2">
                  <AppText variant="caption" className="flex-1">
                    {new Date(rem.reminderDate).toLocaleString()} ({rem.status})
                  </AppText>
                  <Pressable
                    onPress={async () => {
                      await api.reminders.remove(rem.id);
                      await load();
                    }}
                  >
                    <AppText variant="caption" style={{ color: Colors.status.expired }}>
                      Remove
                    </AppText>
                  </Pressable>
                </View>
              </GlassView>
            ))}
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
