import { FileText, Image as ImageIcon, Sparkles } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { Colors, formatBytes, getExpiryBadge } from '../constants/theme';
import type { DocumentSummary } from '../services/api';
import { Badge } from './ui/Badge';
import { Card } from './ui/Card';
import { AppText } from './ui/Text';

export function DocumentCard({
  document,
  onPress,
  index = 0,
}: {
  document: DocumentSummary;
  onPress: () => void;
  index?: number;
}) {
  const expiry = getExpiryBadge(document.expiryDate);
  const isPdf = document.mimeType === 'application/pdf';

  return (
    <Card onPress={onPress} delay={Math.min(index * 45, 220)} className="mb-3">
      <View className="flex-row items-start justify-between gap-3">
        <View className="h-11 w-11 items-center justify-center rounded-xl bg-[#E9F7EF] dark:bg-[#163426]">
          {isPdf ? (
            <FileText size={20} color={Colors.primary} />
          ) : (
            <ImageIcon size={20} color={Colors.primary} />
          )}
        </View>
        <View className="flex-1">
          <AppText variant="subtitle" numberOfLines={1}>
            {document.title}
          </AppText>
          <AppText variant="caption" muted numberOfLines={1} className="mt-0.5">
            {[document.documentType || document.categoryName || 'Document', formatBytes(document.fileSize)]
              .filter(Boolean)
              .join(' • ')}
          </AppText>
        </View>
        {document.processingStatus === 'processing' ? (
          <Badge label="Analyzing" tone="processing" />
        ) : document.processingStatus === 'failed' ? (
          <Badge label="Needs retry" tone="expired" />
        ) : (
          <Badge label={expiry.label} tone={expiry.tone} />
        )}
      </View>

      <View className="mt-3 flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          {document.categoryName ? <Badge label={document.categoryName} tone="neutral" /> : null}
          {document.ownerName ? (
            <AppText variant="caption" muted numberOfLines={1}>
              {document.ownerName}
            </AppText>
          ) : null}
        </View>
        {document.processingStatus === 'completed' && !document.extractionConfirmed ? (
          <View className="flex-row items-center gap-1">
            <Sparkles size={13} color={Colors.primary} />
            <AppText variant="caption" className="text-[#16A36A] font-medium">
              Review AI
            </AppText>
          </View>
        ) : null}
      </View>
    </Card>
  );
}
