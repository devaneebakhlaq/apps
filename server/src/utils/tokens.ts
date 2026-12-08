import { createHash, createHmac, randomBytes, timingSafeEqual } from 'crypto';

export function newSecret(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

export function hashSecret(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export type DownloadTicket = {
  key: string;
  fileName: string;
  mimeType: string;
  exp: number;
};

export function signDownloadTicket(ticket: DownloadTicket, secret: string): string {
  const body = Buffer.from(JSON.stringify(ticket)).toString('base64url');
  const signature = createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${signature}`;
}

export function verifyDownloadTicket(token: string, secret: string): DownloadTicket {
  const [body, signature] = token.split('.');
  if (!body || !signature) {
    throw new Error('Malformed download token');
  }
  const expected = createHmac('sha256', secret).update(body).digest('base64url');
  if (!safeEqual(signature, expected)) {
    throw new Error('Invalid download token');
  }
  const ticket = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as DownloadTicket;
  if (!ticket.key || !ticket.exp || ticket.exp < Date.now()) {
    throw new Error('Expired download token');
  }
  return ticket;
}
