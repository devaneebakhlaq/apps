export const Colors = {
  primary: '#10B981',
  primaryBright: '#34D399',
  primaryPressed: '#059669',
  mint: '#6EE7B7',
  teal: '#2DD4BF',
  secondary: '#D1FAE5',
  secondaryDark: 'rgba(52,211,153,0.14)',
  light: {
    background: '#EEF5F2',
    surface: 'rgba(255,255,255,0.62)',
    surfaceMuted: 'rgba(255,255,255,0.42)',
    text: '#0B1F17',
    textMuted: 'rgba(11,31,23,0.58)',
    textFaint: 'rgba(11,31,23,0.38)',
    border: 'rgba(255,255,255,0.90)',
  },
  dark: {
    background: '#05090A',
    surface: 'rgba(255,255,255,0.06)',
    surfaceMuted: 'rgba(255,255,255,0.035)',
    text: '#F2FBF7',
    textMuted: 'rgba(226,240,234,0.58)',
    textFaint: 'rgba(226,240,234,0.38)',
    border: 'rgba(255,255,255,0.10)',
  },
  status: {
    expired: '#FB7185',
    expiredBg: 'rgba(251,113,133,0.16)',
    expiring: '#FBBF24',
    expiringBg: 'rgba(251,191,36,0.16)',
    valid: '#34D399',
    validBg: 'rgba(52,211,153,0.14)',
    processing: '#60A5FA',
    processingBg: 'rgba(96,165,250,0.16)',
  },
} as const;

export const Gradients = {
  primary: ['#3EE6A8', '#10B981', '#059669'],
  primaryText: ['#6EE7B7', '#10B981'],
  glassDark: ['rgba(255,255,255,0.085)', 'rgba(255,255,255,0.025)'],
  glassLight: ['rgba(255,255,255,0.78)', 'rgba(255,255,255,0.48)'],
  amberIcon: ['rgba(251,191,36,0.28)', 'rgba(251,191,36,0.06)'],
  emeraldIcon: ['rgba(52,211,153,0.22)', 'rgba(45,212,191,0.08)'],
  coralIcon: ['rgba(251,113,133,0.26)', 'rgba(251,113,133,0.06)'],
  skyIcon: ['rgba(96,165,250,0.26)', 'rgba(96,165,250,0.06)'],
} as const;

export const Glass = {
  blurIntensity: { dark: 40, light: 55 },
  borderWidth: 1,
  highlight: { dark: 'rgba(255,255,255,0.14)', light: '#FFFFFF' },
  shadow: { color: '#000000', opacity: 0.28, radius: 16, offsetY: 12 },
  shadowLight: { color: '#10503C', opacity: 0.1, radius: 16, offsetY: 10 },
} as const;

export const Radius = { sm: 12, md: 16, lg: 20, xl: 24, xxl: 28, pill: 999 } as const;
export const Spacing = { screenX: 20, gap: 12, section: 24 } as const;

export const Fonts = {
  soraBold: 'Sora_700Bold',
  soraSemiBold: 'Sora_600SemiBold',
  jakartaRegular: 'PlusJakartaSans_400Regular',
  jakartaMedium: 'PlusJakartaSans_500Medium',
  jakartaSemiBold: 'PlusJakartaSans_600SemiBold',
  jakartaBold: 'PlusJakartaSans_700Bold',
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
