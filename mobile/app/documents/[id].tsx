import { File, Paths } from 'expo-file-system';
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
import { SkeletonBox } from '../../components/ui/Skeleton';
import { AppText } from '../../components/ui/Text';
import { Colors, formatBytes, getExpiryBadge } from '../../constants/theme';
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
      <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714] px-5 pt-4 gap-4">
        <SkeletonBox className="h-8 w-40" />
        <SkeletonBox className="h-56 w-full" />
        <SkeletonBox className="h-32 w-full" />
      </SafeAreaView>
    );
  }

  if (!doc) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#F8FAFC] dark:bg-[#101714] px-6 gap-4">
        <AppText variant="heading">{error ?? 'Document not found'}</AppText>
        <Button label="Go Back" onPress={() => safeGoBack('/(tabs)/documents')} />
      </SafeAreaView>
    );
  }

  const expiry = getExpiryBadge(doc.expiryDate);
  const isImage = doc.mimeType.startsWith('image/');

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714]">
      <View className="flex-row items-center justify-between px-5 py-3">
        <Pressable onPress={() => safeGoBack('/(tabs)/documents')} hitSlop={8}>
          <ArrowLeft size={22} color={Colors.primary} />
        </Pressable>
        <View className="flex-row items-center gap-3">
          <Pressable onPress={() => void handleShare()} hitSlop={8}>
            <Share2 size={20} color={Colors.primary} />
          </Pressable>
          <Pressable onPress={() => router.push(`/documents/edit/${doc.id}`)} hitSlop={8}>
            <Edit3 size={20} color={Colors.primary} />
          </Pressable>
          <Pressable onPress={confirmDelete} hitSlop={8}>
            <Trash2 size={20} color="#DC2626" />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerClassName="px-5 pb-12 gap-4">
        <View>
          <AppText variant="title" className="text-2xl">
            {doc.title}
          </AppText>
          <View className="mt-2 flex-row flex-wrap items-center gap-2">
            <Badge label={expiry.label} tone={expiry.tone} />
            <Badge label={formatBytes(doc.fileSize)} tone="neutral" />
            {doc.processingStatus === 'processing' ? (
              <Badge label="Processing AI" tone="processing" />
            ) : null}
          </View>
        </View>

        {error ? (
          <View className="rounded-xl bg-[#FEE2E2] p-3">
            <AppText variant="caption" className="text-[#DC2626]">
              {error}
            </AppText>
          </View>
        ) : null}

        {doc.processingStatus === 'failed' ? (
          <Card className="border-[#FCA5A5] bg-[#FEE2E2] dark:bg-[#451A1A] gap-3">
            <AppText variant="subtitle" className="text-[#DC2626] dark:text-[#FCA5A5]">
              AI extraction failed
            </AppText>
            <AppText variant="caption" className="text-[#991B1B] dark:text-[#FECACA]">
              {doc.processingError ?? 'The document could not be analyzed.'}
            </AppText>
            <Button
              label="Retry Extraction"
              loading={busy === 'retry'}
              onPress={() => void handleRetry()}
              icon={<RefreshCw size={16} color="#FFFFFF" />}
            />
          </Card>
        ) : null}

        {doc.processingStatus === 'completed' && !doc.extractionConfirmed ? (
          <Card className="border-[#16A36A] bg-[#E9F7EF] dark:bg-[#163426] flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <AppText variant="subtitle" className="text-[#16A36A] dark:text-[#4ADE80]">
                Review extracted fields
              </AppText>
              <AppText variant="caption" muted>
                Confirm or adjust AI-detected dates and numbers.
              </AppText>
            </View>
            <Button
              label="Review"
              onPress={() => router.push(`/documents/edit/${doc.id}`)}
              className="px-4 py-2"
            />
          </Card>
        ) : null}

        {/* File Preview */}
        <Card className="p-3">
          {isImage && previewUrl ? (
            <Image
              source={{ uri: previewUrl }}
              className="h-64 w-full rounded-xl bg-black/5"
              resizeMode="contain"
            />
          ) : (
            <View className="items-center py-6 gap-3">
              <FileText size={36} color={Colors.primary} />
              <AppText variant="subtitle" numberOfLines={1}>
                {doc.fileName}
              </AppText>
              {previewUrl ? (
                <Button
                  label="Open Authorized File"
                  variant="secondary"
                  icon={<ExternalLink size={16} color={Colors.primary} />}
                  onPress={() => void Linking.openURL(previewUrl)}
                />
              ) : null}
            </View>
          )}
        </Card>

        {/* AI Summary */}
        <Card className="gap-2.5">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5">
              <Sparkles size={16} color={Colors.primary} />
              <AppText variant="subtitle">AI Summary</AppText>
            </View>
            <Pressable onPress={() => void handleSummary()} disabled={busy === 'summary'}>
              <AppText variant="caption" className="text-[#16A36A] font-semibold">
                {busy === 'summary' ? 'Refreshing...' : 'Regenerate'}
              </AppText>
            </Pressable>
          </View>
          <AppText variant="body" muted>
            {doc.aiSummary ?? doc.description ?? 'No summary generated yet.'}
          </AppText>
        </Card>

        {/* Extracted Fields */}
        <Card className="gap-2.5">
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
              <View key={label} className="flex-row justify-between gap-4 border-b border-[#F1F5F9] dark:border-[#22302A] pb-2">
                <AppText variant="caption" muted>
                  {label}
                </AppText>
                <AppText variant="label" className="text-right flex-1">
                  {val}
                </AppText>
              </View>
            ) : null,
          )}
        </Card>

        {doc.keyInformation.length > 0 ? (
          <Card className="gap-2">
            <AppText variant="subtitle">Key Information</AppText>
            {doc.keyInformation.map((item, idx) => (
              <AppText key={`${idx}-${item}`} variant="caption" muted>
                • {item}
              </AppText>
            ))}
          </Card>
        ) : null}

        {/* Reminders */}
        <Card className="gap-3">
          <View className="flex-row items-center gap-2">
            <BellPlus size={18} color={Colors.primary} />
            <AppText variant="subtitle">Expiry Reminders</AppText>
          </View>
          {doc.expiryDate ? (
            <View className="flex-row flex-wrap gap-2">
              {PRESETS.map((preset) => (
                <Pressable
                  key={preset.key}
                  onPress={() => void handleAddPreset(preset.key)}
                  className="rounded-full bg-[#E9F7EF] dark:bg-[#163426] px-3 py-1.5"
                >
                  <AppText variant="caption" className="text-[#16A36A] dark:text-[#4ADE80] font-semibold">
                    + {preset.label}
                  </AppText>
                </Pressable>
              ))}
            </View>
          ) : (
            <AppText variant="caption" muted>
              Add an expiry date in Edit to enable reminder presets.
            </AppText>
          )}
          {reminders.map((rem) => (
            <View
              key={rem.id}
              className="flex-row items-center justify-between rounded-xl bg-[#F8FAFC] dark:bg-[#22302A] px-3 py-2"
            >
              <AppText variant="caption">
                {new Date(rem.reminderDate).toLocaleString()} ({rem.status})
              </AppText>
              <Pressable
                onPress={async () => {
                  await api.reminders.remove(rem.id);
                  await load();
                }}
              >
                <AppText variant="caption" className="text-[#DC2626]">
                  Remove
                </AppText>
              </Pressable>
            </View>
          ))}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
