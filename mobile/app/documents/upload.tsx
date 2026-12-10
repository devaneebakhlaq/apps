import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, FileText, ImagePlus, UploadCloud } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import { GlassView } from '../../components/ui/GlassView';
import { IconBadge } from '../../components/ui/IconBadge';
import { Input } from '../../components/ui/Input';
import { LottiePulse } from '../../components/ui/LottiePulse';
import { AppText } from '../../components/ui/Text';
import { MAX_UPLOAD_BYTES } from '../../constants/limits';
import { Colors, formatBytes, Gradients } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { api, ApiError, type Category } from '../../services/api';
import { safeGoBack } from '../../utils/navigation';

type SelectedAsset = {
  uri: string;
  name: string;
  type: string;
  size?: number;
};

const SIZE_LIMIT_MSG = 'File too large. Max 4 MB (about 12 PDF pages).';

export default function UploadDocumentScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const { isDark } = useAppTheme();
  const { showToast } = useToast();
  const accent = isDark ? Colors.primaryBright : Colors.primaryPressed;

  const [asset, setAsset] = useState<SelectedAsset | null>(null);
  const [title, setTitle] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [stage, setStage] = useState<'idle' | 'uploading' | 'processing'>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void api.categories
      .list()
      .then((res) => setCategories(res.data))
      .catch(() => undefined);
  }, []);

  const pickFile = async () => {
    setError(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png'],
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets[0]) return;
      const picked = result.assets[0];
      if (picked.size && picked.size > MAX_UPLOAD_BYTES) {
        setError(SIZE_LIMIT_MSG);
        showToast({ title: 'File too large', message: SIZE_LIMIT_MSG, tone: 'coral' });
        return;
      }
      const rawName = picked.name || 'document.pdf';
      const lower = rawName.toLowerCase();
      const mime =
        picked.mimeType === 'image/png' || lower.endsWith('.png')
          ? 'image/png'
          : picked.mimeType === 'image/jpeg' ||
              picked.mimeType === 'image/jpg' ||
              lower.endsWith('.jpg') ||
              lower.endsWith('.jpeg')
            ? 'image/jpeg'
            : 'application/pdf';
      setAsset({
        uri: picked.uri,
        name: rawName,
        type: mime,
        size: picked.size,
      });
      if (!title) {
        setTitle(rawName.replace(/\.[^.]+$/, ''));
      }
    } catch {
      setError('Could not open file picker. Please try again.');
    }
  };

  const pickImage = async () => {
    setError(null);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setError('Photo library permission is required to choose an image');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.9,
      });
      if (result.canceled || !result.assets[0]) return;
      const picked = result.assets[0];

      const actions =
        picked.width && picked.width > 1600 ? [{ resize: { width: 1600 } }] : [];
      const normalized = await ImageManipulator.manipulateAsync(
        picked.uri,
        actions,
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG },
      );
      if (picked.fileSize && picked.fileSize > MAX_UPLOAD_BYTES * 3) {
        setError(SIZE_LIMIT_MSG);
        showToast({ title: 'Image too large', message: SIZE_LIMIT_MSG, tone: 'coral' });
        return;
      }
      const baseName = (picked.fileName || 'gallery-document').replace(/\.[^.]+$/, '');
      setAsset({
        uri: normalized.uri,
        name: `${baseName}.jpg`,
        type: 'image/jpeg',
        size: picked.fileSize,
      });
      if (!title) {
        setTitle(baseName);
      }
    } catch {
      setError('Could not load the selected gallery image. Please try another photo.');
    }
  };

  useEffect(() => {
    if (params.mode !== 'gallery') return;
    const timer = setTimeout(() => {
      void pickImage();
    }, 280);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const uploadAndExtract = async () => {
    if (!asset) return;
    setError(null);
    setStage('uploading');
    setProgress(0);
    showToast({
      title: 'Uploading…',
      message: "You can leave the app, we'll notify you.",
      tone: 'emerald',
    });
    try {
      const { document } = await api.documents.upload(
        {
          uri: asset.uri,
          name: asset.name,
          type: asset.type,
          title: title.trim() || undefined,
          categoryId,
        },
        (pct) => setProgress(pct),
      );
      setStage('processing');
      try {
        await api.documents.process(document.id);
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
        router.replace(`/documents/edit/${document.id}`);
      } catch {
        router.replace(`/documents/${document.id}`);
      }
    } catch (err) {
      setStage('idle');
      const msg =
        err instanceof ApiError && err.code === 'FILE_TOO_LARGE'
          ? SIZE_LIMIT_MSG
          : err instanceof ApiError && err.code === 'TOO_MANY_PAGES'
            ? err.message
            : err instanceof ApiError
              ? err.message
              : 'Upload failed';
      setError(msg);
      showToast({ title: 'Upload failed', message: msg, tone: 'coral' });
    }
  };

  if (stage !== 'idle') {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-transparent px-6">
        <LottiePulse size={96} />
        <AppText variant="heading" className="mt-5 text-center">
          {stage === 'uploading' ? 'Uploading document...' : 'Extracting details with Gemini...'}
        </AppText>
        <AppText variant="caption" muted className="mt-1 text-center">
          {stage === 'uploading'
            ? `${Math.round(progress * 100)}% complete`
            : 'Reading text, dates, and issuing authority'}
        </AppText>
        <AppText variant="caption" muted className="mt-2 text-center max-w-[270px]">
          You can minimise the app — we&apos;ll notify you when it&apos;s done.
        </AppText>
        {stage === 'uploading' ? (
          <View
            className="mt-5 h-2.5 w-64 overflow-hidden rounded-full"
            style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(11,31,23,0.1)' }}
          >
            <View style={{ width: `${Math.round(progress * 100)}%`, height: '100%', overflow: 'hidden', borderRadius: 999 }}>
              <LinearGradient
                colors={Gradients.primary}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
            </View>
          </View>
        ) : null}
        <View className="mt-6 w-64">
          <Button
            label="Continue in background"
            variant="secondary"
            onPress={() => safeGoBack('/(tabs)/home')}
          />
        </View>
      </SafeAreaView>
    );
  }

  const isImageAsset = asset?.type.startsWith('image/');

  return (
    <SafeAreaView className="flex-1 bg-transparent">
      <View className="flex-row items-center gap-3 px-5 py-3">
        <Pressable onPress={() => safeGoBack('/(tabs)/documents')} hitSlop={8}>
          <GlassView radius={14} contentStyle={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
            <ArrowLeft size={20} color={accent} />
          </GlassView>
        </Pressable>
        <AppText variant="heading">Upload Document</AppText>
      </View>

      <ScrollView contentContainerClassName="px-5 pt-2 pb-10 gap-5">
        <View className="gap-2">
          <View className="flex-row gap-3">
            <Button
              label="Pick PDF / File"
              variant="secondary"
              icon={<UploadCloud size={18} color={accent} />}
              onPress={() => void pickFile()}
              className="flex-1"
            />
            <Button
              label="Pick Image"
              variant="outline"
              icon={<ImagePlus size={18} color={accent} />}
              onPress={() => void pickImage()}
              className="flex-1"
            />
          </View>
          <AppText variant="caption" muted className="text-center">
            PDF, JPG or PNG · max 4 MB · max 12 pages
          </AppText>
        </View>

        {asset ? (
          <Card radius={24} padding={16}>
            <View className="gap-3">
              {isImageAsset ? (
                <Image
                  source={{ uri: asset.uri }}
                  className="h-44 w-full rounded-2xl bg-black/10"
                  resizeMode="cover"
                />
              ) : null}
              <View className="flex-row items-center gap-3">
                <IconBadge icon={<FileText size={20} color={accent} />} size={44} />
                <View className="flex-1">
                  <AppText variant="subtitle" numberOfLines={1}>
                    {asset.name}
                  </AppText>
                  <AppText variant="caption" muted>
                    {asset.type} {asset.size ? `· ${formatBytes(asset.size)}` : ''}
                  </AppText>
                </View>
              </View>
            </View>
          </Card>
        ) : (
          <GlassView
            radius={24}
            padding={28}
            useBlur={false}
            borderColor={isDark ? 'rgba(255,255,255,0.16)' : 'rgba(16,185,129,0.28)'}
            contentStyle={{ alignItems: 'center', borderStyle: 'dashed' }}
          >
            <IconBadge icon={<UploadCloud size={26} color={accent} />} size={58} glow />
            <AppText variant="subtitle" className="mt-3">
              No file chosen yet
            </AppText>
            <AppText variant="caption" muted className="mt-1 text-center">
              PDF, JPG or PNG · max 4 MB · max 12 pages
            </AppText>
          </GlassView>
        )}

        <Input
          label="Title (optional)"
          placeholder="e.g. Health Insurance Policy"
          value={title}
          onChangeText={setTitle}
        />

        <View className="gap-2">
          <AppText variant="label">Category</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 py-0.5">
            {categories.map((cat) => {
              const active = categoryId === cat.id;
              return (
                <Chip
                  key={cat.id}
                  label={cat.name}
                  active={active}
                  onPress={() => setCategoryId(active ? null : cat.id)}
                />
              );
            })}
          </ScrollView>
        </View>

        {error ? (
          <View className="rounded-2xl border border-[#FB7185]/40 bg-[#FB7185]/15 p-3">
            <AppText variant="caption" style={{ color: Colors.status.expired }}>
              {error}
            </AppText>
          </View>
        ) : null}

        <Button
          label="Upload & Analyze"
          onPress={() => void uploadAndExtract()}
          disabled={!asset}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
