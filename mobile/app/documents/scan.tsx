import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as ImageManipulator from 'expo-image-manipulator';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ArrowLeft, Camera, Check, RotateCw, Trash2 } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { GlassView } from '../../components/ui/GlassView';
import { IconBadge } from '../../components/ui/IconBadge';
import { Input } from '../../components/ui/Input';
import { LottiePulse } from '../../components/ui/LottiePulse';
import { AppText } from '../../components/ui/Text';
import { MAX_SCAN_PAGES } from '../../constants/limits';
import { Colors, Gradients } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { api, ApiError, type Category } from '../../services/api';
import { safeGoBack } from '../../utils/navigation';

type ScannedPage = {
  uri: string;
  name: string;
  type: string;
};

export default function ScanDocumentScreen() {
  const { isDark } = useAppTheme();
  const { showToast } = useToast();
  const accent = isDark ? Colors.primaryBright : Colors.primaryPressed;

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

  const atPageLimit = pages.length >= MAX_SCAN_PAGES;

  const capturePage = async () => {
    if (!cameraRef.current || atPageLimit) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
    setError(null);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 });
      if (!photo?.uri) return;
      const manipulated = await ImageManipulator.manipulateAsync(
        photo.uri,
        photo.width && photo.width > 1600 ? [{ resize: { width: 1600 } }] : [],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG },
      );
      setPages((prev) => {
        if (prev.length >= MAX_SCAN_PAGES) return prev;
        return [
          ...prev,
          {
            uri: manipulated.uri,
            name: `scan-page-${prev.length + 1}.jpg`,
            type: 'image/jpeg',
          },
        ];
      });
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
    showToast({
      title: 'Uploading…',
      message: "You can leave the app, we'll notify you.",
      tone: 'emerald',
    });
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
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
        router.replace(`/documents/edit/${document.id}`);
      } catch {
        router.replace(`/documents/${document.id}`);
      }
    } catch (err) {
      setStage('idle');
      const msg =
        err instanceof ApiError && err.code === 'FILE_TOO_LARGE'
          ? 'File too large. Max 4 MB (about 12 PDF pages).'
          : err instanceof ApiError
            ? err.message
            : 'Scan upload failed';
      setError(msg);
      showToast({ title: 'Scan upload failed', message: msg, tone: 'coral' });
    }
  };

  if (stage !== 'idle') {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-transparent px-6">
        <LottiePulse size={96} />
        <AppText variant="heading" className="mt-5 text-center">
          {stage === 'uploading' ? 'Uploading scanned PDF...' : 'Analyzing with Gemini...'}
        </AppText>
        <AppText variant="caption" muted className="mt-1 text-center max-w-[260px]">
          {stage === 'uploading'
            ? `${Math.round(progress * 100)}% uploaded`
            : 'Extracting dates, issuer, and key details'}
        </AppText>
        <AppText variant="caption" muted className="mt-2 text-center max-w-[270px]">
          You can minimise the app — we&apos;ll notify you when it&apos;s done.
        </AppText>
      </SafeAreaView>
    );
  }

  if (!permission) {
    return <SafeAreaView className="flex-1 bg-transparent" />;
  }

  if (!permission.granted) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-transparent px-6 gap-4">
        <IconBadge icon={<Camera size={36} color={accent} />} size={80} glow />
        <AppText variant="heading" className="text-center mt-2">
          Camera permission needed
        </AppText>
        <AppText variant="body" muted className="text-center max-w-[280px]">
          Grant camera access to scan multi-page documents directly into your vault.
        </AppText>
        <View className="w-full max-w-[280px] gap-3 mt-2">
          <Button label="Allow Camera" onPress={() => void requestPermission()} />
          <Button
            label="Upload File Instead"
            variant="secondary"
            onPress={() => router.replace('/documents/upload')}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (reviewMode) {
    return (
      <SafeAreaView className="flex-1 bg-transparent">
        <View className="flex-row items-center justify-between px-5 py-3">
          <Pressable onPress={() => setReviewMode(false)} className="flex-row items-center gap-2">
            <GlassView radius={14} contentStyle={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
              <ArrowLeft size={18} color={accent} />
            </GlassView>
            <AppText variant="label" style={{ color: accent }}>
              Add pages
            </AppText>
          </Pressable>
          <AppText variant="subtitle">
            {pages.length} / {MAX_SCAN_PAGES} pages
          </AppText>
        </View>

        <ScrollView contentContainerClassName="px-5 pb-10 gap-4">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3 py-2">
            {pages.map((page, index) => (
              <GlassView key={`${page.uri}-${index}`} radius={22} padding={10} useBlur={false} style={{ width: 204 }}>
                <Image source={{ uri: page.uri }} className="h-64 w-full rounded-xl bg-black/10" resizeMode="cover" />
                <View className="mt-2.5 flex-row items-center justify-between">
                  <AppText variant="caption" muted>
                    Page {index + 1}
                  </AppText>
                  <View className="flex-row gap-3">
                    <Pressable onPress={() => void rotatePage(index)} hitSlop={8}>
                      <RotateCw size={18} color={accent} />
                    </Pressable>
                    <Pressable onPress={() => removePage(index)} hitSlop={8}>
                      <Trash2 size={18} color={Colors.status.expired} />
                    </Pressable>
                  </View>
                </View>
              </GlassView>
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
            className="h-11 w-11 items-center justify-center rounded-full bg-black/55 border border-white/15"
          >
            <ArrowLeft size={20} color="#FFFFFF" />
          </Pressable>
          <View className="rounded-full bg-black/60 border border-white/15 px-3.5 py-1.5">
            <AppText variant="caption" className="text-white">
              {pages.length} / {MAX_SCAN_PAGES} pages
            </AppText>
          </View>
        </View>

        {atPageLimit ? (
          <View className="rounded-2xl border border-[#FBBF24]/50 bg-black/75 p-3">
            <AppText variant="caption" style={{ color: Colors.status.expiring }} className="text-center">
              Maximum 12 pages reached. Tap Next to review and save.
            </AppText>
          </View>
        ) : null}

        {error ? (
          <View className="rounded-2xl border border-[#FB7185]/50 bg-black/75 p-3">
            <AppText variant="caption" style={{ color: Colors.status.expired }}>
              {error}
            </AppText>
          </View>
        ) : null}

        <View className="gap-3">
          {pages.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
              {pages.map((page, index) => (
                <View key={`${page.uri}-${index}`} className="rounded-xl overflow-hidden border border-white/40">
                  <Image source={{ uri: page.uri }} className="h-16 w-12" />
                </View>
              ))}
            </ScrollView>
          ) : null}

          <GlassView radius={28} padding={14} intensity={50}>
            <View className="flex-row items-center justify-between">
              <View className="w-20" />
              <Pressable
                disabled={atPageLimit}
                onPress={() => void capturePage()}
                style={{
                  width: 76,
                  height: 76,
                  borderRadius: 38,
                  borderWidth: 4,
                  borderColor: '#FFFFFF',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: atPageLimit ? 0.4 : 1,
                }}
              >
                <View style={{ width: 58, height: 58, borderRadius: 29, overflow: 'hidden' }}>
                  <LinearGradient
                    colors={Gradients.primary}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                </View>
              </Pressable>
              <Pressable
                onPress={() => pages.length > 0 && setReviewMode(true)}
                className={`flex-row items-center gap-1.5 rounded-full px-4 py-2.5 ${
                  pages.length > 0 ? 'bg-[#10B981]' : 'bg-white/15'
                }`}
              >
                <Check size={16} color={pages.length > 0 ? '#04130D' : '#FFFFFF'} />
                <AppText
                  variant="label"
                  style={{ color: pages.length > 0 ? '#04130D' : '#FFFFFF' }}
                >
                  Next
                </AppText>
              </Pressable>
            </View>
          </GlassView>
        </View>
      </SafeAreaView>
    </View>
  );
}
