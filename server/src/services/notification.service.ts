import { eq, inArray } from 'drizzle-orm';
import { db } from '../config/database';
import { deviceTokens, notifications } from '../db/schema';

type ExpoPushMessage = import('expo-server-sdk').ExpoPushMessage;

async function loadExpo() {
  const module = await import('expo-server-sdk');
  return {
    Expo: module.Expo ?? module.default,
    module,
  };
}

export async function registerDevice(input: {
  userId: string;
  expoPushToken: string;
  deviceType?: string | null;
}) {
  const { Expo } = await loadExpo();
  if (!Expo.isExpoPushToken(input.expoPushToken)) {
    return { registered: false };
  }
  await db
    .insert(deviceTokens)
    .values({
      userId: input.userId,
      expoPushToken: input.expoPushToken,
      deviceType: input.deviceType ?? null,
    })
    .onConflictDoUpdate({
      target: deviceTokens.expoPushToken,
      set: { userId: input.userId, deviceType: input.deviceType ?? null },
    });
  return { registered: true };
}

export async function createNotification(input: {
  userId: string;
  title: string;
  message: string;
  type: string;
}) {
  const [row] = await db.insert(notifications).values(input).returning();
  return row;
}

export async function sendPush(
  userId: string,
  title: string,
  body: string,
  data: Record<string, unknown> = { type: 'expiry' },
  channelId = 'reminders',
): Promise<void> {
  const { Expo } = await loadExpo();
  const expo = new Expo();
  const tokens = await db.select().from(deviceTokens).where(eq(deviceTokens.userId, userId));
  const messages: ExpoPushMessage[] = [];
  const invalid: string[] = [];
  for (const token of tokens) {
    if (!Expo.isExpoPushToken(token.expoPushToken)) {
      invalid.push(token.expoPushToken);
      continue;
    }
    messages.push({ to: token.expoPushToken, title, body, sound: 'default', data, channelId });
  }
  const chunks = expo.chunkPushNotifications(messages);
  for (const chunk of chunks) {
    try {
      const tickets = await expo.sendPushNotificationsAsync(chunk);
      tickets.forEach((ticket, index) => {
        if (ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered') {
          const target = chunk[index]?.to;
          if (typeof target === 'string') invalid.push(target);
        }
      });
    } catch {
      // Push delivery is best-effort. The in-app notification is already stored.
    }
  }
  if (invalid.length > 0) {
    await db.delete(deviceTokens).where(inArray(deviceTokens.expoPushToken, invalid));
  }
}
