import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';
import { router } from 'expo-router';
import { ArrowLeft, Camera, Check, RotateCw, Trash2 } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { LottiePulse } from '../../components/ui/LottiePulse';
import { AppText } from '../../components/ui/Text';
import { Colors } from '../../constants/theme';
import { api, ApiError, type Category } from '../../services/api';
import { safeGoBack } from '../../utils/navigation';

type ScannedPage = {
  uri: string;
  name: string;
  type: string;
};

export default function ScanDocumentScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const [pages, setPages] = useState<ScannedPage[]>([]);
  const [reviewMode, setReviewMode] = useState(false);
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

  const capturePage = async () => {
    if (!cameraRef.current) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 });
      if (!photo?.uri) return;
      const manipulated = await ImageManipulator.manipulateAsync(
        photo.uri,
        photo.width && photo.width > 1600 ? [{ resize: { width: 1600 } }] : [],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG },
      );
      setPages((prev) => [
        ...prev,
        {
          uri: manipulated.uri,
          name: `scan-page-${prev.length + 1}.jpg`,
          type: 'image/jpeg',
        },
      ]);
    } catch {
      setError('Could not capture photo. Try again.');
    }
  };

  const rotatePage = async (index: number) => {
    const target = pages[index];
    if (!target) return;
    try {
      const result = await ImageManipulator.manipulateAsync(
        target.uri,
        [{ rotate: 90 }],
        { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG },
      );
      setPages((prev) =>
        prev.map((item, idx) => (idx === index ? { ...item, uri: result.uri } : item)),
      );
    } catch {
      setError('Could not rotate image');
    }
  };

  const removePage = (index: number) => {
    setPages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const submitScan = async () => {
    if (pages.length === 0) return;
    setError(null);
    setStage('uploading');
    setProgress(0);
    try {
      const { document } = await api.documents.scan(
        {
          pages,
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
      setError(err instanceof ApiError ? err.message : 'Scan upload failed');
    }
  };

  if (stage !== 'idle') {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#F8FAFC] dark:bg-[#101714] px-6">
        <LottiePulse size={96} />
        <AppText variant="heading" className="mt-5 text-center">
          {stage === 'uploading' ? 'Uploading scanned PDF...' : 'Analyzing with Gemini...'}
        </AppText>
        <AppText variant="caption" muted className="mt-1 text-center max-w-[260px]">
          {stage === 'uploading'
            ? `${Math.round(progress * 100)}% uploaded`
            : 'Extracting dates, issuer, and key details'}
        </AppText>
      </SafeAreaView>
    );
  }

  if (!permission) {
    return <SafeAreaView className="flex-1 bg-[#101714]" />;
  }

  if (!permission.granted) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#F8FAFC] dark:bg-[#101714] px-6 gap-4">
        <Camera size={42} color={Colors.primary} />
        <AppText variant="heading" className="text-center">
          Camera permission needed
        </AppText>
        <AppText variant="body" muted className="text-center max-w-[280px]">
          Grant camera access to scan multi-page documents directly into your vault.
        </AppText>
        <Button label="Allow Camera" onPress={() => void requestPermission()} />
        <Button label="Upload File Instead" variant="secondary" onPress={() => router.replace('/documents/upload')} />
      </SafeAreaView>
    );
  }

  if (reviewMode) {
    return (
      <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714]">
        <View className="flex-row items-center justify-between px-5 py-3">
          <Pressable onPress={() => setReviewMode(false)} className="flex-row items-center gap-1.5">
            <ArrowLeft size={20} color={Colors.primary} />
            <AppText variant="label" className="text-[#16A36A]">
              Add pages
            </AppText>
          </Pressable>
          <AppText variant="subtitle">{pages.length} page(s)</AppText>
        </View>

        <ScrollView contentContainerClassName="px-5 pb-10 gap-4">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3 py-2">
            {pages.map((page, index) => (
              <View
                key={`${page.uri}-${index}`}
                className="w-52 rounded-2xl border border-[#E2E8F0] dark:border-[#2B3A33] bg-white dark:bg-[#1A2520] p-2.5"
              >
                <Image source={{ uri: page.uri }} className="h-64 w-full rounded-xl bg-black/10" resizeMode="cover" />
                <View className="mt-2.5 flex-row items-center justify-between">
                  <AppText variant="caption" muted>
                    Page {index + 1}
                  </AppText>
                  <View className="flex-row gap-3">
                    <Pressable onPress={() => void rotatePage(index)} hitSlop={8}>
                      <RotateCw size={18} color={Colors.primary} />
                    </Pressable>
                    <Pressable onPress={() => removePage(index)} hitSlop={8}>
                      <Trash2 size={18} color="#DC2626" />
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}
          </ScrollView>

          <Input
            label="Document title (optional)"
            placeholder="e.g. Passport scan"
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
            <View className="rounded-xl border border-[#FCA5A5] dark:border-[#991B1B] bg-[#FEE2E2] dark:bg-[#451A1A] p-3">
              <AppText variant="caption" className="text-[#DC2626] dark:text-[#FCA5A5]">
                {error}
              </AppText>
            </View>
          ) : null}

          <Button
            label="Save & Extract Fields"
            onPress={() => void submitScan()}
            disabled={pages.length === 0}
          />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <View className="flex-1 bg-black">
      <CameraView ref={cameraRef} style={{ flex: 1 }} facing="back" mode="picture" />
      <SafeAreaView className="absolute inset-0 justify-between px-5 py-4">
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={() => safeGoBack('/(tabs)/documents')}
            className="h-10 w-10 items-center justify-center rounded-full bg-black/50"
          >
            <ArrowLeft size={20} color="#FFFFFF" />
          </Pressable>
          <View className="rounded-full bg-black/55 px-3.5 py-1.5">
            <AppText variant="caption" className="text-white font-semibold">
              {pages.length} page{pages.length === 1 ? '' : 's'} captured
            </AppText>
          </View>
        </View>

        {error ? (
          <View className="rounded-xl border border-[#FCA5A5] dark:border-[#991B1B] bg-[#FEE2E2] dark:bg-[#451A1A] p-3">
            <AppText variant="caption" className="text-[#DC2626] dark:text-[#FCA5A5]">
              {error}
            </AppText>
          </View>
        ) : null}

        <View className="gap-4">
          {pages.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
              {pages.map((page, index) => (
                <Image
                  key={`${page.uri}-${index}`}
                  source={{ uri: page.uri }}
                  className="h-16 w-12 rounded-lg border border-white/60"
                />
              ))}
            </ScrollView>
          ) : null}

          <View className="flex-row items-center justify-between pb-3">
            <View className="w-20" />
            <Pressable
              onPress={() => void capturePage()}
              className="h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-[#16A36A]/90 p-1"
            >
              <View className="h-14 w-14 rounded-full bg-white" />
            </Pressable>
            <Pressable
              onPress={() => pages.length > 0 && setReviewMode(true)}
              className={`flex-row items-center gap-1.5 rounded-full px-4 py-2.5 ${
                pages.length > 0 ? 'bg-[#16A36A]' : 'bg-white/20'
              }`}
            >
              <Check size={16} color="#FFFFFF" />
              <AppText variant="label" className="text-white">
                Next
              </AppText>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}
