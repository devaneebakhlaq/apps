import { GoogleGenAI } from '@google/genai';
import { env } from './env';

let client: GoogleGenAI | null = null;

export function isGeminiConfigured(): boolean {
  return Boolean(env.geminiApiKey);
}

export function getGeminiClient(): GoogleGenAI {
  if (!env.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }
  if (!client) {
    client = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }
  return client;
}

export function getGeminiModel(): string {
  return env.geminiModel;
}
