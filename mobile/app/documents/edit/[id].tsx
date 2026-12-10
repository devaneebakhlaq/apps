import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, CheckCircle2, Sparkles } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { SkeletonBox } from '../../../components/ui/Skeleton';
import { AppText } from '../../../components/ui/Text';
import { Colors } from '../../../constants/theme';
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
      router.replace(`/documents/${doc.id}`);
    } catch (err) {
      setErrors({ form: err instanceof ApiError ? err.message : 'Could not save changes' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714] px-5 pt-4 gap-4">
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
    <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#101714]">
      <View className="flex-row items-center justify-between px-5 py-3">
        <Pressable onPress={() => safeGoBack('/(tabs)/documents')} hitSlop={8}>
          <ArrowLeft size={22} color={Colors.primary} />
        </Pressable>
        <AppText variant="heading">Review & Edit</AppText>
        <View className="w-6" />
      </View>

      <ScrollView contentContainerClassName="px-5 pb-12 gap-4">
        {doc?.processingStatus === 'completed' && !doc.extractionConfirmed ? (
          <Card className="bg-[#E9F7EF] dark:bg-[#163426] border-[#16A36A] flex-row items-center gap-3">
            <Sparkles size={20} color={Colors.primary} />
            <AppText variant="caption" className="flex-1 text-[#17221D] dark:text-[#F1F5F3]">
              Verify the AI-extracted fields below and tap Confirm & Save.
            </AppText>
          </Card>
        ) : null}

        <View className="gap-1">
          <View className="flex-row items-center justify-between">
            <AppText variant="label">Title</AppText>
            {confidenceBadge('title')}
          </View>
          <Input value={title} onChangeText={setTitle} error={errors.title} />
        </View>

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

        <View className="gap-1">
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

        <View className="gap-1">
          <View className="flex-row items-center justify-between">
            <AppText variant="label">Owner Name</AppText>
            {confidenceBadge('ownerName')}
          </View>
          <Input placeholder="Full name on document" value={ownerName} onChangeText={setOwnerName} />
        </View>

        <View className="gap-1">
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

        <View className="gap-1">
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
          <View className="flex-1 gap-1">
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
          <View className="flex-1 gap-1">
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
          numberOfLines={3}
        />

        {errors.form ? (
          <View className="rounded-xl border border-[#FCA5A5] dark:border-[#991B1B] bg-[#FEE2E2] dark:bg-[#451A1A] p-3">
            <AppText variant="caption" className="text-[#DC2626] dark:text-[#FCA5A5]">
              {errors.form}
            </AppText>
          </View>
        ) : null}

        <Button
          label={doc?.extractionConfirmed ? 'Save Changes' : 'Confirm & Save'}
          loading={saving}
          icon={<CheckCircle2 size={18} color="#FFFFFF" />}
          onPress={() => void onSave()}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
