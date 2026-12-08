import React from 'react';
import { Text, View } from 'react-native';

type Tone = 'expired' | 'expiring' | 'valid' | 'processing' | 'neutral';

const toneClasses: Record<Tone, { bg: string; text: string }> = {
  expired: {
    bg: 'bg-[#FEE2E2] dark:bg-[#451A1A]',
    text: 'text-[#DC2626] dark:text-[#FCA5A5]',
  },
  expiring: {
    bg: 'bg-[#FEF3C7] dark:bg-[#452A10]',
    text: 'text-[#B45309] dark:text-[#FCD34D]',
  },
  valid: {
    bg: 'bg-[#E9F7EF] dark:bg-[#163426]',
    text: 'text-[#16A36A] dark:text-[#4ADE80]',
  },
  processing: {
    bg: 'bg-[#E0F2FE] dark:bg-[#142D42]',
    text: 'text-[#0284C7] dark:text-[#7DD3FC]',
  },
  neutral: {
    bg: 'bg-[#F1F5F9] dark:bg-[#22302A]',
    text: 'text-[#758078] dark:text-[#9BA8A1]',
  },
};

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const styles = toneClasses[tone];
  return (
    <View className={`self-start rounded-full px-2.5 py-1 ${styles.bg}`}>
      <Text className={`text-xs font-semibold ${styles.text}`}>{label}</Text>
    </View>
  );
}
