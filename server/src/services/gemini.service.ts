import { getGeminiClient, getGeminiModel, isGeminiConfigured } from '../config/gemini';
import { AppError } from '../utils/errors';
import {
  assistantAnswerJsonSchema,
  assistantAnswerSchema,
  extractionJsonSchema,
  extractionSchema,
  searchIntentJsonSchema,
  searchIntentSchema,
  summarySchema,
  type DocumentExtraction,
  type SearchIntent,
} from './extraction.schema';

const EXTRACTION_PROMPT = `You extract facts from a personal document.
Return only the JSON object described by the schema.
Use null for any field that is not explicitly present. Never invent dates, names, numbers, or organizations.
Dates must be YYYY-MM-DD when a full date is visible, otherwise null.
confidence values are between 0 and 1, or null when you are unsure.
extractedText should contain the relevant text you can actually read, or null.`;

function parseJson(text: string | undefined): unknown {
  if (!text) throw new AppError(502, 'AI_INVALID_RESPONSE', 'The model returned an empty response');
  try {
    return JSON.parse(text);
  } catch {
    throw new AppError(502, 'AI_INVALID_RESPONSE', 'The model returned invalid JSON');
  }
}

async function withTimeout<T>(work: Promise<T>, ms = 60_000): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new AppError(504, 'AI_TIMEOUT', 'The model timed out')), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function mapGeminiError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const message = error instanceof Error ? error.message : '';
  if (/429|rate limit|resource_exhausted/i.test(message)) {
    return new AppError(429, 'AI_RATE_LIMIT', 'The document intelligence service is busy. Try again shortly.');
  }
  if (/timeout/i.test(message)) {
    return new AppError(504, 'AI_TIMEOUT', 'The model timed out');
  }
  return new AppError(502, 'AI_ERROR', 'Document intelligence is temporarily unavailable');
}

export function assertGeminiConfigured(): void {
  if (!isGeminiConfigured()) {
    throw new AppError(503, 'AI_NOT_CONFIGURED', 'Gemini is not configured on the server');
  }
}

async function generateJson(parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }>, schema: unknown) {
  assertGeminiConfigured();
  const ai = getGeminiClient();
  const preferred = getGeminiModel();
  const models = Array.from(new Set([preferred, 'gemini-3.5-flash-lite', 'gemini-2.5-flash-lite']));

  let lastError: unknown;
  for (const model of models) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: [{ role: 'user', parts }],
          config: {
            responseMimeType: 'application/json',
            responseJsonSchema: schema,
          },
        }),
      );
      return parseJson(response.text);
    } catch (error) {
      lastError = error;
      const message = error instanceof Error ? error.message : '';
      if (!/404|not available|unsupported|not found/i.test(message)) break;
      console.warn(`[Gemini] Model ${model} unavailable; trying fallback`);
    }
  }

  console.error('[Gemini] Generation failed:', lastError instanceof Error ? lastError.message : lastError);
  throw mapGeminiError(lastError);
}

export async function extractDocument(input: { buffer: Buffer; mimeType: string }): Promise<DocumentExtraction> {
  if (input.buffer.length > 15 * 1024 * 1024) {
    throw new AppError(400, 'FILE_TOO_LARGE', 'This document is too large for AI processing');
  }
  const raw = await generateJson(
    [
      { inlineData: { mimeType: input.mimeType, data: input.buffer.toString('base64') } },
      { text: EXTRACTION_PROMPT },
    ],
    extractionJsonSchema,
  );
  const parsed = extractionSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AppError(502, 'AI_INVALID_RESPONSE', 'Extracted data did not match the expected format');
  }
  return parsed.data;
}

export async function summarizeDocument(context: Record<string, unknown>): Promise<string> {
  const raw = await generateJson(
    [
      {
        text: `Write a short factual summary of this personal document using only the JSON below. Do not add facts that are not present.\n${JSON.stringify(context)}`,
      },
    ],
    { type: 'object', properties: { summary: { type: 'string' } }, required: ['summary'] },
  );
  const parsed = summarySchema.safeParse(raw);
  if (!parsed.success) {
    throw new AppError(502, 'AI_INVALID_RESPONSE', 'The summary was not usable');
  }
  return parsed.data.summary;
}

export async function interpretSearch(question: string): Promise<SearchIntent> {
  const raw = await generateJson(
    [
      {
        text: `Convert this document search question into filters. Use null when a filter is not implied. expiryStatus is expired, expiring_soon, valid, or any.\nQuestion: ${question}`,
      },
    ],
    searchIntentJsonSchema,
  );
  const parsed = searchIntentSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AppError(502, 'AI_INVALID_RESPONSE', 'The search could not be understood');
  }
  return parsed.data;
}

export async function answerFromDocuments(input: {
  question: string;
  documents: Array<Record<string, unknown>>;
}): Promise<{ answer: string; documentIds: string[] }> {
  if (input.documents.length === 0) {
    return {
      answer: 'I could not find that in your documents.',
      documentIds: [],
    };
  }
  const raw = await generateJson(
    [
      {
        text: `Answer the question using only the user's documents in the JSON. If the answer is not there, say you could not find it. documentIds must be chosen only from the provided ids.\nQuestion: ${input.question}\nDocuments: ${JSON.stringify(input.documents)}`,
      },
    ],
    assistantAnswerJsonSchema,
  );
  const parsed = assistantAnswerSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AppError(502, 'AI_INVALID_RESPONSE', 'The assistant response was not usable');
  }
  return parsed.data;
}
