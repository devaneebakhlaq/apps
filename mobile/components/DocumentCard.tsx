import { FileText, IdCard, Image as ImageIcon, RotateCcw, Sparkles } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { Colors, Fonts, formatBytes, getExpiryBadge } from '../constants/theme';
import { useAppTheme } from '../context/ThemeContext';
import type { DocumentSummary } from '../services/api';
import { Badge } from './ui/Badge';
import { Card } from './ui/Card';
import { IconBadge } from './ui/IconBadge';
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
  const { isDark } = useAppTheme();
  const expiry = getExpiryBadge(document.expiryDate);
  const isImage = document.mimeType.startsWith('image/');
  const isIdentity =
    /identity|passport|id\b|license/i.test(document.categoryName ?? '') ||
    /identity|passport|id\b|license/i.test(document.documentType ?? '');
  const iconColor = isDark ? Colors.primaryBright : Colors.primaryPressed;

  const icon = isIdentity ? (
    <IdCard size={22} color={iconColor} />
  ) : isImage ? (
    <ImageIcon size={22} color={iconColor} />
  ) : (
    <FileText size={22} color={iconColor} />
  );

  const staggerDelay = index < 8 ? index * 60 : 0;

  return (
    <Card
      onPress={onPress}
      delay={staggerDelay}
      useBlur={false}
      padding={16}
      containerStyle={{ marginBottom: 12 }}
    >
      <View className="flex-row items-start justify-between gap-3">
        <IconBadge icon={icon} tone="emerald" size={46} />
        <View className="flex-1">
          <AppText
            numberOfLines={1}
            style={{
              fontFamily: Fonts.soraSemiBold,
              fontSize: 16,
              lineHeight: 21,
              color: isDark ? Colors.dark.text : Colors.light.text,
            }}
          >
            {document.title}
          </AppText>
          <AppText variant="caption" muted numberOfLines={1} className="mt-1">
            {[document.documentType || document.categoryName || 'Document', formatBytes(document.fileSize)]
              .filter(Boolean)
              .join(' · ')}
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

      <View className="mt-3 flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2 flex-1">
          {document.processingStatus === 'failed' ? (
            <View className="flex-row items-center gap-1">
              <RotateCcw size={13} color={Colors.status.expired} />
              <AppText variant="caption" style={{ color: Colors.status.expired }}>
                Tap to retry
              </AppText>
            </View>
          ) : null}
          {document.categoryName ? <Badge label={document.categoryName} tone="valid" /> : null}
          {document.ownerName ? (
            <AppText variant="caption" faint numberOfLines={1} className="flex-1">
              {document.ownerName}
            </AppText>
          ) : null}
        </View>
        {document.processingStatus === 'completed' && !document.extractionConfirmed ? (
          <View className="flex-row items-center gap-1">
            <Sparkles size={13} color={iconColor} />
            <AppText variant="caption" style={{ color: iconColor }}>
              Review AI
            </AppText>
          </View>
        ) : null}
      </View>
    </Card>
  );
}
