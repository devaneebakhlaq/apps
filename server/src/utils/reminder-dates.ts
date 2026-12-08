import { DateTime } from 'luxon';

export const REMINDER_PRESETS = [
  { type: '30_days', daysBefore: 30 },
  { type: '15_days', daysBefore: 15 },
  { type: '7_days', daysBefore: 7 },
  { type: '1_day', daysBefore: 1 },
  { type: 'on_date', daysBefore: 0 },
] as const;

export type PresetReminderType = (typeof REMINDER_PRESETS)[number]['type'];

export function reminderInstant(input: {
  expiryDate: string;
  daysBefore: number;
  timezone: string;
  hour?: number;
}): Date {
  const zone = DateTime.now().setZone(input.timezone).isValid ? input.timezone : 'UTC';
  const expiry = DateTime.fromISO(input.expiryDate, { zone });
  if (!expiry.isValid) {
    throw new Error('Invalid expiry date');
  }
  const scheduled = expiry
    .startOf('day')
    .minus({ days: input.daysBefore })
    .set({ hour: input.hour ?? 9, minute: 0, second: 0, millisecond: 0 });
  return scheduled.toUTC().toJSDate();
}
