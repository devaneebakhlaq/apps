import { z } from 'zod';

const nullableString = z.string().trim().min(1).nullable();
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullable();
const confidenceValue = z.number().min(0).max(1).nullable();

export const extractionSchema = z.object({
  title: nullableString,
  documentType: nullableString,
  ownerName: nullableString,
  issuingAuthority: nullableString,
  issueDate: isoDate,
  expiryDate: isoDate,
  referenceNumber: nullableString,
  importantDates: z
    .array(
      z.object({
        label: z.string().trim().min(1),
        date: isoDate,
      }),
    )
    .default([]),
  keyInformation: z.array(z.string().trim().min(1)).default([]),
  description: nullableString,
  extractedText: z.string().nullable(),
  confidence: z
    .object({
      title: confidenceValue.optional(),
      documentType: confidenceValue.optional(),
      ownerName: confidenceValue.optional(),
      issuingAuthority: confidenceValue.optional(),
      issueDate: confidenceValue.optional(),
      expiryDate: confidenceValue.optional(),
      referenceNumber: confidenceValue.optional(),
    })
    .nullable()
    .default(null),
});

export type DocumentExtraction = z.infer<typeof extractionSchema>;

export const extractionJsonSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    title: { type: ['string', 'null'] },
    documentType: { type: ['string', 'null'] },
    ownerName: { type: ['string', 'null'] },
    issuingAuthority: { type: ['string', 'null'] },
    issueDate: { type: ['string', 'null'], description: 'YYYY-MM-DD or null' },
    expiryDate: { type: ['string', 'null'], description: 'YYYY-MM-DD or null' },
    referenceNumber: { type: ['string', 'null'] },
    importantDates: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          label: { type: 'string' },
          date: { type: ['string', 'null'] },
        },
        required: ['label', 'date'],
      },
    },
    keyInformation: { type: 'array', items: { type: 'string' } },
    description: { type: ['string', 'null'] },
    extractedText: { type: ['string', 'null'] },
    confidence: {
      type: ['object', 'null'],
      additionalProperties: false,
      properties: {
        title: { type: ['number', 'null'] },
        documentType: { type: ['number', 'null'] },
        ownerName: { type: ['number', 'null'] },
        issuingAuthority: { type: ['number', 'null'] },
        issueDate: { type: ['number', 'null'] },
        expiryDate: { type: ['number', 'null'] },
        referenceNumber: { type: ['number', 'null'] },
      },
    },
  },
  required: [
    'title',
    'documentType',
    'ownerName',
    'issuingAuthority',
    'issueDate',
    'expiryDate',
    'referenceNumber',
    'importantDates',
    'keyInformation',
    'description',
    'extractedText',
    'confidence',
  ],
} as const;

export const searchIntentSchema = z.object({
  keywords: z.string().trim().min(1).nullable().default(null),
  categoryName: z.string().trim().min(1).nullable().default(null),
  documentType: z.string().trim().min(1).nullable().default(null),
  ownerName: z.string().trim().min(1).nullable().default(null),
  issuingAuthority: z.string().trim().min(1).nullable().default(null),
  expiryStatus: z.enum(['expired', 'expiring_soon', 'valid', 'any']).nullable().default('any'),
  expiringWithinDays: z.number().int().positive().nullable().default(null),
});

export type SearchIntent = z.infer<typeof searchIntentSchema>;

export const searchIntentJsonSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    keywords: { type: ['string', 'null'] },
    categoryName: { type: ['string', 'null'] },
    documentType: { type: ['string', 'null'] },
    ownerName: { type: ['string', 'null'] },
    issuingAuthority: { type: ['string', 'null'] },
    expiryStatus: { type: ['string', 'null'], enum: ['expired', 'expiring_soon', 'valid', 'any', null] },
    expiringWithinDays: { type: ['integer', 'null'] },
  },
  required: [
    'keywords',
    'categoryName',
    'documentType',
    'ownerName',
    'issuingAuthority',
    'expiryStatus',
    'expiringWithinDays',
  ],
} as const;

export const assistantAnswerSchema = z.object({
  answer: z.string().trim().min(1),
  documentIds: z.array(z.string().uuid()).default([]),
});

export const assistantAnswerJsonSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    answer: { type: 'string' },
    documentIds: { type: 'array', items: { type: 'string' } },
  },
  required: ['answer', 'documentIds'],
} as const;

export const summarySchema = z.object({
  summary: z.string().trim().min(1),
});
