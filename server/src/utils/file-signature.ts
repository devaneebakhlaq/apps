import { AppError } from './errors';

const ALLOWED_MIME = new Set(['application/pdf', 'image/jpeg', 'image/png']);

const EXT_BY_MIME: Record<string, string[]> = {
  'application/pdf': ['pdf'],
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
};

export function extensionOf(fileName: string): string {
  const parts = fileName.toLowerCase().split('.');
  return parts.length > 1 ? (parts.pop() ?? '') : '';
}

export function sniffMime(buffer: Buffer): string | null {
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString('utf8') === '%PDF-') {
    return 'application/pdf';
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  return null;
}

export function normalizeDeclaredMime(mime: string | undefined): string {
  const value = (mime ?? '').toLowerCase().split(';')[0].trim();
  if (value === 'image/jpg') return 'image/jpeg';
  return value;
}

export function assertAllowedDocument(input: {
  fileName: string;
  declaredMime?: string;
  buffer: Buffer;
}): { mimeType: string; extension: string } {
  if (!input.buffer.length) {
    throw new AppError(400, 'INVALID_FILE', 'The uploaded file is empty');
  }
  const detected = sniffMime(input.buffer);
  if (!detected || !ALLOWED_MIME.has(detected)) {
    throw new AppError(400, 'INVALID_FILE', 'Only PDF, JPG, and PNG files are allowed');
  }
  const extension = extensionOf(input.fileName);
  const allowedExtensions = EXT_BY_MIME[detected] ?? [];
  if (!allowedExtensions.includes(extension)) {
    throw new AppError(400, 'INVALID_FILE', 'File extension does not match the file contents');
  }
  const declared = normalizeDeclaredMime(input.declaredMime);
  if (declared && declared !== detected) {
    throw new AppError(400, 'INVALID_FILE', 'Declared file type does not match the file contents');
  }
  return { mimeType: detected, extension };
}
