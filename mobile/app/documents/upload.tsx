import * as DocumentPicker from 'expo-document-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, FileText, ImagePlus, UploadCloud } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { LottiePulse } from '../../components/ui/LottiePulse';
import { AppText } from '../../components/ui/Text';
import { Colors, formatBytes } from '../../constants/theme';
import { api, ApiError, type Category } from '../../services/api';
import { safeGoBack } from '../../utils/navigation';

const MAX_BYTES = 20 * 1024 * 1024;

type SelectedAsset = {
  uri: string;
  name: string;
  type: string;
  size?: number;
};

export default function UploadDocumentScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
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
      if (picked.size && picked.size > MAX_BYTES) {
        setError('Files must be 20 MB or smaller');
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
      if (picked.fileSize && picked.fileSize > MAX_BYTES) {
        setError('Images must be 20 MB or smaller');
        return;
      }

      // Normalize & resize gallery image so it stays fast and under Vercel's 4.5 MB payload limit.
      const actions =
        picked.width && picked.width > 1600 ? [{ resize: { width: 1600 } }] : [];
      const normalized = await ImageManipulator.manipulateAsync(
        picked.uri,
        actions,
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG },
      );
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
        router.replace(`/documents/edit/${document.id}`);
      } catch {
        router.replace(`/documents/${document.id}`);
      }
    } catch (err) {
      setStage('idle');
      setError(err instanceof ApiError ? err.message : 'Upload failed');
    }
  };

  if (stage !== 'idle') {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#F8FAFC] dark:bg-[#101714] px-6">
        <LottiePulse size={96} />
        <AppText variant="heading" className="mt-5 text-center">
          {stage === 'uploading' ? 'Uploading document...' : 'Extracting details with Gemini...'}
        </AppText>
        <AppText variant="caption" muted className="mt-1 text-center">
          {stage === 'uploading'
            ? `${Math.round(progress * 100)}% complete`
            : 'Reading text, dates, and issuing authority'}
        </AppText>
        {stage === 'uploading' ? (
          <View className="mt-5 h-2.5 w-64 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#22302A]">
            <View
              style={{ width: `${Math.round(progress * 100)}%` }}
              className="h-full rounded-full bg-[#16A36A]"
            />
          </View>
        ) : null}
      </SafeAreaView>
    );
  }

  const isImageAsset = asset?.type.startsWith('image/');

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714]">
      <View className="flex-row items-center gap-3 px-5 py-3">
        <Pressable onPress={() => safeGoBack('/(tabs)/documents')} hitSlop={8}>
          <ArrowLeft size={22} color={Colors.primary} />
        </Pressable>
        <AppText variant="heading">Upload Document</AppText>
      </View>

      <ScrollView contentContainerClassName="px-5 pt-2 pb-10 gap-5">
        <View className="flex-row gap-3">
          <Button
            label="Pick PDF / File"
            variant="secondary"
            icon={<UploadCloud size={18} color={Colors.primary} />}
            onPress={() => void pickFile()}
            className="flex-1"
          />
          <Button
            label="Pick Image"
            variant="outline"
            icon={<ImagePlus size={18} color={Colors.primary} />}
            onPress={() => void pickImage()}
            className="flex-1"
          />
        </View>

        {asset ? (
          <Card className="gap-3">
            {isImageAsset ? (
              <Image
                source={{ uri: asset.uri }}
                className="h-44 w-full rounded-xl bg-black/5"
                resizeMode="cover"
              />
            ) : null}
            <View className="flex-row items-center gap-3">
              <View className="h-11 w-11 items-center justify-center rounded-xl bg-[#E9F7EF] dark:bg-[#163426]">
                <FileText size={20} color={Colors.primary} />
              </View>
              <View className="flex-1">
                <AppText variant="subtitle" numberOfLines={1}>
                  {asset.name}
                </AppText>
                <AppText variant="caption" muted>
                  {asset.type} {asset.size ? `• ${formatBytes(asset.size)}` : ''}
                </AppText>
              </View>
            </View>
          </Card>
        ) : (
          <Card className="items-center py-8 border-dashed">
            <UploadCloud size={30} color={Colors.primary} />
            <AppText variant="subtitle" className="mt-2">
              No file chosen yet
            </AppText>
            <AppText variant="caption" muted className="mt-1 text-center">
              Supports PDF, JPG, and PNG up to 20 MB
            </AppText>
          </Card>
        )}

        <Input
          label="Title (optional)"
          placeholder="e.g. Health Insurance Policy"
          value={title}
          onChangeText={setTitle}
        />

        <View className="gap-2">
          <AppText variant="label">Category</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            {categories.map((cat) => {
              const active = categoryId === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => setCategoryId(active ? null : cat.id)}
                  className={`rounded-full px-3.5 py-2 ${
                    active
                      ? 'bg-[#16A36A]'
                      : 'border border-[#E2E8F0] dark:border-[#2B3A33] bg-white dark:bg-[#1A2520]'
                  }`}
                >
                  <AppText variant="caption" className={active ? 'text-white font-semibold' : ''}>
                    {cat.name}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {error ? (
          <View className="rounded-xl bg-[#FEE2E2] dark:bg-[#451A1A] p-3">
            <AppText variant="caption" className="text-[#DC2626] dark:text-[#FCA5A5]">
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
