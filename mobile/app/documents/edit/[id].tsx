import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, CheckCircle2, Sparkles } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Chip } from '../../../components/ui/Chip';
import { GlassView } from '../../../components/ui/GlassView';
import { Input } from '../../../components/ui/Input';
import { SkeletonBox } from '../../../components/ui/Skeleton';
import { AppText } from '../../../components/ui/Text';
import { Colors } from '../../../constants/theme';
import { useAppTheme } from '../../../context/ThemeContext';
import { useToast } from '../../../context/ToastContext';
import { api, ApiError, type Category, type DocumentDetail } from '../../../services/api';
import { safeGoBack } from '../../../utils/navigation';

const editSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(160),
  documentType: z.string().trim().max(120).optional(),
  ownerName: z.string().trim().max(160).optional(),
  issuingAuthority: z.string().trim().max(160).optional(),
  referenceNumber: z.string().trim().max(120).optional(),
  issueDate: z
    .string()
    .trim()
    .refine((v) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Use YYYY-MM-DD format'),
  expiryDate: z
    .string()
    .trim()
    .refine((v) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Use YYYY-MM-DD format'),
  notes: z.string().trim().max(5000).optional(),
});

export default function EditDocumentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isDark } = useAppTheme();
  const { showToast } = useToast();
  const accent = isDark ? Colors.primaryBright : Colors.primaryPressed;

  const [doc, setDoc] = useState<DocumentDetail | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [documentType, setDocumentType] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [ownerName, setOwnerName] = useState('');
  const [issuingAuthority, setIssuingAuthority] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  useEffect(() => {
    if (!id) return;
    Promise.all([api.documents.get(id), api.categories.list()])
      .then(([docRes, catsRes]) => {
        const d = docRes.document;
        setDoc(d);
        setCategories(catsRes.data);
        setTitle(d.title ?? '');
        setDocumentType(d.documentType ?? '');
        setCategoryId(d.categoryId ?? null);
        setOwnerName(d.ownerName ?? '');
        setIssuingAuthority(d.issuingAuthority ?? '');
        setReferenceNumber(d.referenceNumber ?? '');
        setIssueDate(d.issueDate ?? '');
        setExpiryDate(d.expiryDate ?? '');
        setNotes(d.notes ?? '');
      })
      .catch((err) => {
        setErrors({ form: err instanceof ApiError ? err.message : 'Unable to load document' });
      })
      .finally(() => setLoading(false));
  }, [id]);

  const onSave = async () => {
    if (!doc) return;
    const parsed = editSchema.safeParse({
      title,
      documentType,
      ownerName,
      issuingAuthority,
      referenceNumber,
      issueDate,
      expiryDate,
      notes,
    });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setErrors({
        title: flat.title?.[0],
        issueDate: flat.issueDate?.[0],
        expiryDate: flat.expiryDate?.[0],
      });
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await api.documents.update(doc.id, {
        title: parsed.data.title,
        documentType: parsed.data.documentType || null,
        categoryId,
        ownerName: parsed.data.ownerName || null,
        issuingAuthority: parsed.data.issuingAuthority || null,
        referenceNumber: parsed.data.referenceNumber || null,
        issueDate: parsed.data.issueDate || null,
        expiryDate: parsed.data.expiryDate || null,
        notes: parsed.data.notes || null,
        confirmExtraction: true,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      showToast({ title: 'Saved', message: 'Document details updated.', tone: 'emerald' });
      router.replace(`/documents/${doc.id}`);
    } catch (err) {
      setErrors({ form: err instanceof ApiError ? err.message : 'Could not save changes' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-transparent px-5 pt-4 gap-4">
        <SkeletonBox className="h-8 w-44" />
        <SkeletonBox className="h-14 w-full" />
        <SkeletonBox className="h-14 w-full" />
        <SkeletonBox className="h-14 w-full" />
      </SafeAreaView>
    );
  }

  const confidenceBadge = (field: string) => {
    const score = doc?.confidence?.[field];
    if (typeof score !== 'number') return null;
    const pct = Math.round(score * 100);
    return <Badge label={`AI ${pct}%`} tone={pct >= 75 ? 'valid' : 'expiring'} />;
  };

  return (
    <SafeAreaView className="flex-1 bg-transparent">
      <View className="flex-row items-center justify-between px-5 py-3">
        <Pressable onPress={() => safeGoBack('/(tabs)/documents')} hitSlop={8}>
          <GlassView radius={14} contentStyle={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
            <ArrowLeft size={20} color={accent} />
          </GlassView>
        </Pressable>
        <AppText variant="heading">Review & Edit</AppText>
        <View className="w-10" />
      </View>

      <ScrollView contentContainerClassName="px-5 pb-12 gap-4">
        {doc?.processingStatus === 'completed' && !doc.extractionConfirmed ? (
          <Card borderColor="rgba(52,211,153,0.4)">
            <View className="flex-row items-center gap-3">
              <Sparkles size={20} color={accent} />
              <AppText variant="caption" className="flex-1">
                Verify the AI-extracted fields below and tap Confirm & Save.
              </AppText>
            </View>
          </Card>
        ) : null}

        <View className="gap-1.5">
          <View className="flex-row items-center justify-between">
            <AppText variant="label">Title</AppText>
            {confidenceBadge('title')}
          </View>
          <Input value={title} onChangeText={setTitle} error={errors.title} />
        </View>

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

        <View className="gap-1.5">
          <View className="flex-row items-center justify-between">
            <AppText variant="label">Document Type</AppText>
            {confidenceBadge('documentType')}
          </View>
          <Input
            placeholder="e.g. Passport, Insurance Policy"
            value={documentType}
            onChangeText={setDocumentType}
          />
        </View>

        <View className="gap-1.5">
          <View className="flex-row items-center justify-between">
            <AppText variant="label">Owner Name</AppText>
            {confidenceBadge('ownerName')}
          </View>
          <Input placeholder="Full name on document" value={ownerName} onChangeText={setOwnerName} />
        </View>

        <View className="gap-1.5">
          <View className="flex-row items-center justify-between">
            <AppText variant="label">Issuing Authority</AppText>
            {confidenceBadge('issuingAuthority')}
          </View>
          <Input
            placeholder="Organization or agency"
            value={issuingAuthority}
            onChangeText={setIssuingAuthority}
          />
        </View>

        <View className="gap-1.5">
          <View className="flex-row items-center justify-between">
            <AppText variant="label">Reference Number</AppText>
            {confidenceBadge('referenceNumber')}
          </View>
          <Input
            placeholder="ID / Policy / Certificate number"
            value={referenceNumber}
            onChangeText={setReferenceNumber}
          />
        </View>

        <View className="flex-row gap-3">
          <View className="flex-1 gap-1.5">
            <View className="flex-row items-center justify-between">
              <AppText variant="label">Issue Date</AppText>
              {confidenceBadge('issueDate')}
            </View>
            <Input
              placeholder="YYYY-MM-DD"
              value={issueDate}
              onChangeText={setIssueDate}
              error={errors.issueDate}
            />
          </View>
          <View className="flex-1 gap-1.5">
            <View className="flex-row items-center justify-between">
              <AppText variant="label">Expiry Date</AppText>
              {confidenceBadge('expiryDate')}
            </View>
            <Input
              placeholder="YYYY-MM-DD"
              value={expiryDate}
              onChangeText={setExpiryDate}
              error={errors.expiryDate}
            />
          </View>
        </View>

        <Input
          label="Notes"
          placeholder="Personal notes..."
          value={notes}
          onChangeText={setNotes}
          multiline
          height={90}
        />

        {errors.form ? (
          <View className="rounded-2xl border border-[#FB7185]/40 bg-[#FB7185]/15 p-3">
            <AppText variant="caption" style={{ color: Colors.status.expired }}>
              {errors.form}
            </AppText>
          </View>
        ) : null}

        <Button
          label={doc?.extractionConfirmed ? 'Save Changes' : 'Confirm & Save'}
          loading={saving}
          icon={<CheckCircle2 size={18} color="#04130D" />}
          onPress={() => void onSave()}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
