export const Colors = {
  primary: '#16A36A',
  primaryPressed: '#128556',
  secondary: '#E9F7EF',
  secondaryDark: '#163426',
  light: {
    background: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceMuted: '#F1F5F9',
    text: '#17221D',
    textMuted: '#758078',
    border: '#E2E8F0',
  },
  dark: {
    background: '#101714',
    surface: '#1A2520',
    surfaceMuted: '#22302A',
    text: '#F1F5F3',
    textMuted: '#9BA8A1',
    border: '#2B3A33',
  },
  status: {
    expired: '#DC2626',
    expiredBg: '#FEE2E2',
    expiring: '#D97706',
    expiringBg: '#FEF3C7',
    valid: '#16A36A',
    validBg: '#E9F7EF',
    processing: '#0284C7',
    processingBg: '#E0F2FE',
  },
} as const;

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export function getExpiryBadge(expiryDate: string | null | undefined): {
  label: string;
  tone: 'expired' | 'expiring' | 'valid' | 'neutral';
} {
  if (!expiryDate) return { label: 'No expiry', tone: 'neutral' };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${expiryDate}T00:00:00`);
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { label: `Expired ${Math.abs(diffDays)}d ago`, tone: 'expired' };
  if (diffDays === 0) return { label: 'Expires today', tone: 'expired' };
  if (diffDays <= 30) return { label: `Expires in ${diffDays}d`, tone: 'expiring' };
  return { label: `Valid until ${expiryDate}`, tone: 'valid' };
}
