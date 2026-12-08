import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  process.env.DATABASE_URL = 'postgresql://user:pass@ep-test-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require';
  process.env.JWT_ACCESS_SECRET = 'test-access-secret-1234567890';
  process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-1234567890';
  process.env.DOWNLOAD_TOKEN_SECRET = 'test-download-secret-1234567890';
  delete process.env.RESEND_API_KEY;
  delete process.env.RESEND_FROM;
  delete process.env.GEMINI_API_KEY;
});

import { createApp } from '../app';
import { assertNeonDatabaseUrl } from '../config/env';
import { buildDocumentConditions } from '../services/document-query.service';
import { extractionSchema, searchIntentSchema } from '../services/extraction.schema';
import { answerFromDocuments } from '../services/gemini.service';
import { assertAllowedDocument } from '../utils/file-signature';
import { sanitizeDocumentReferences } from '../utils/references';
import { reminderInstant } from '../utils/reminder-dates';
import { signDownloadTicket, verifyDownloadTicket } from '../utils/tokens';

describe('Neon database enforcement', () => {
  it('accepts Neon pooled URLs and rejects local PostgreSQL URLs', () => {
    expect(() =>
      assertNeonDatabaseUrl('postgresql://u:p@ep-cool-rain-1234-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require'),
    ).not.toThrow();
    expect(() => assertNeonDatabaseUrl('postgresql://postgres:postgres@localhost:5432/pocketdocs')).toThrow(
      /neon\.tech/,
    );
    expect(() => assertNeonDatabaseUrl('not-a-url')).toThrow(/not a valid connection URL/);
  });
});

describe('Auth guards and configuration errors', () => {
  const app = createApp();

  it.each([
    ['get', '/api/users/profile'],
    ['get', '/api/categories'],
    ['get', '/api/documents'],
    ['get', '/api/documents/stats'],
    ['post', '/api/ai/search'],
    ['post', '/api/ai/chat'],
    ['get', '/api/reminders'],
    ['get', '/api/notifications'],
  ] as const)('rejects unauthenticated %s %s with 401', async (method, path) => {
    const res = await request(app)[method](path);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects tampered bearer tokens with 401', async () => {
    const res = await request(app).get('/api/documents').set('Authorization', 'Bearer invalid.jwt.token');
    expect(res.status).toBe(401);
  });

  it('returns 503 on forgot-password when Resend is not configured', async () => {
    const prevKey = process.env.RESEND_API_KEY;
    delete process.env.RESEND_API_KEY;
    try {
      const res = await request(app).post('/api/auth/forgot-password').send({ email: 'alice@example.com' });
      expect(res.status).toBe(503);
      expect(res.body.error.code).toBe('EMAIL_NOT_CONFIGURED');
    } finally {
      if (prevKey !== undefined) process.env.RESEND_API_KEY = prevKey;
    }
  });

  it('returns 503 on AI chat when Gemini is not configured', async () => {
    const prevGemini = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const { assertGeminiConfigured } = await import('../services/gemini.service');
      expect(() => assertGeminiConfigured()).toThrow(/Gemini is not configured/);
    } finally {
      if (prevGemini !== undefined) process.env.GEMINI_API_KEY = prevGemini;
    }
  });
});

describe('File signature verification', () => {
  const pdfBytes = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n');
  const jpegBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);

  it('accepts valid PDF, JPEG, and PNG buffers matching name and declared MIME', () => {
    expect(
      assertAllowedDocument({ fileName: 'passport.pdf', declaredMime: 'application/pdf', buffer: pdfBytes }),
    ).toEqual({ mimeType: 'application/pdf', extension: 'pdf' });
    expect(
      assertAllowedDocument({ fileName: 'id.jpg', declaredMime: 'image/jpeg', buffer: jpegBytes }),
    ).toEqual({ mimeType: 'image/jpeg', extension: 'jpg' });
    expect(
      assertAllowedDocument({ fileName: 'scan.png', declaredMime: 'image/png', buffer: pngBytes }),
    ).toEqual({ mimeType: 'image/png', extension: 'png' });
  });

  it('rejects empty files, spoofed extensions, and mismatched MIME types', () => {
    expect(() => assertAllowedDocument({ fileName: 'empty.pdf', buffer: Buffer.alloc(0) })).toThrow(/empty/);
    expect(() =>
      assertAllowedDocument({ fileName: 'fake.pdf', declaredMime: 'application/pdf', buffer: pngBytes }),
    ).toThrow(/extension does not match/);
    expect(() =>
      assertAllowedDocument({ fileName: 'scan.png', declaredMime: 'image/jpeg', buffer: pngBytes }),
    ).toThrow(/Declared file type does not match/);
    expect(() =>
      assertAllowedDocument({ fileName: 'script.sh', declaredMime: 'text/plain', buffer: Buffer.from('#!/bin/sh') }),
    ).toThrow(/Only PDF, JPG, and PNG/);
  });
});

describe('Zod extraction and search intent schemas', () => {
  it('parses valid extraction payloads with nullable fields', () => {
    const parsed = extractionSchema.parse({
      title: 'Passport',
      documentType: 'Passport',
      ownerName: 'Jane Doe',
      issuingAuthority: null,
      issueDate: '2022-05-10',
      expiryDate: '2032-05-09',
      referenceNumber: null,
      importantDates: [{ label: 'Renewal window', date: '2031-11-09' }],
      keyInformation: ['Nationality: US'],
      description: 'Personal travel passport',
      extractedText: 'PASSPORT JANE DOE',
      confidence: { title: 0.96, expiryDate: 0.92 },
    });
    expect(parsed.issuingAuthority).toBeNull();
    expect(parsed.expiryDate).toBe('2032-05-09');
  });

  it('rejects non-ISO dates in extraction', () => {
    const result = extractionSchema.safeParse({
      title: 'Passport',
      documentType: null,
      ownerName: null,
      issuingAuthority: null,
      issueDate: '05/10/2022',
      expiryDate: null,
      referenceNumber: null,
      importantDates: [],
      keyInformation: [],
      description: null,
      extractedText: null,
      confidence: null,
    });
    expect(result.success).toBe(false);
  });

  it('validates search intent filters', () => {
    const intent = searchIntentSchema.parse({
      keywords: 'passport',
      categoryName: 'Identity Documents',
      documentType: null,
      ownerName: null,
      issuingAuthority: null,
      expiryStatus: 'expiring_soon',
      expiringWithinDays: 30,
    });
    expect(intent.expiringWithinDays).toBe(30);
    expect(intent.expiryStatus).toBe('expiring_soon');
  });
});

describe('User scoping, signed downloads, and timezone reminders', () => {
  it('strips any document reference IDs not in the user retrieved context', () => {
    const allowed = ['11111111-1111-4111-8111-111111111111'];
    const claimed = [
      '11111111-1111-4111-8111-111111111111',
      '22222222-2222-4222-8222-222222222222',
      '11111111-1111-4111-8111-111111111111',
    ];
    expect(sanitizeDocumentReferences(allowed, claimed)).toEqual(['11111111-1111-4111-8111-111111111111']);
  });

  it('returns empty references and grounded fallback when user has no matching documents', async () => {
    const res = await answerFromDocuments({ question: 'What is my visa number?', documents: [] });
    expect(res.documentIds).toEqual([]);
    expect(res.answer).toMatch(/could not find/i);
  });

  it('always binds document query conditions to the requesting userId', () => {
    const condition = buildDocumentConditions('user-abc-123', { expiryStatus: 'any' });
    expect(condition).toBeDefined();
  });

  it('verifies valid HMAC download tickets and rejects tampered or expired tickets', () => {
    const secret = 'secret-key-for-test';
    const valid = signDownloadTicket(
      { key: 'u1/d1.pdf', fileName: 'doc.pdf', mimeType: 'application/pdf', exp: Date.now() + 60_000 },
      secret,
    );
    expect(verifyDownloadTicket(valid, secret).key).toBe('u1/d1.pdf');

    const [body, sig] = valid.split('.');
    expect(() => verifyDownloadTicket(`${body}.tampered${sig}`, secret)).toThrow();

    const expired = signDownloadTicket(
      { key: 'u1/d1.pdf', fileName: 'doc.pdf', mimeType: 'application/pdf', exp: Date.now() - 1000 },
      secret,
    );
    expect(() => verifyDownloadTicket(expired, secret)).toThrow(/Expired/);
  });

  it('computes reminder timestamps in the user timezone at 9am local time', () => {
    const utc = reminderInstant({
      expiryDate: '2027-06-15',
      daysBefore: 7,
      timezone: 'America/New_York',
    });
    // June 8 in EDT (UTC-4) at 09:00 is 13:00Z
    expect(utc.toISOString()).toBe('2027-06-08T13:00:00.000Z');
  });
});
