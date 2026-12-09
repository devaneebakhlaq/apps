import { GetObjectCommand, PutObjectCommand, DeleteObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import fs from 'fs/promises';
import path from 'path';
import { env } from '../config/env';
import { AppError } from '../utils/errors';
import { signDownloadTicket } from '../utils/tokens';

export type StoredObject = {
  key: string;
};

export interface ObjectStorage {
  put(key: string, body: Buffer, mimeType: string): Promise<void>;
  get(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
  createDownloadUrl(input: { key: string; fileName: string; mimeType: string }): Promise<{
    url: string;
    expiresAt: string;
  }>;
}

function safeKey(key: string): string {
  const normalized = key.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized || normalized.includes('..')) {
    throw new AppError(400, 'INVALID_STORAGE_KEY', 'Invalid storage key');
  }
  return normalized;
}

class LocalStorage implements ObjectStorage {
  constructor(private readonly root: string) {}

  private resolve(key: string): string {
    const safe = safeKey(key);
    const full = path.resolve(this.root, safe);
    const root = path.resolve(this.root);
    if (!full.startsWith(root)) {
      throw new AppError(400, 'INVALID_STORAGE_KEY', 'Invalid storage key');
    }
    return full;
  }

  async put(key: string, body: Buffer): Promise<void> {
    const full = this.resolve(key);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, body);
  }

  async get(key: string): Promise<Buffer> {
    return fs.readFile(this.resolve(key));
  }

  async delete(key: string): Promise<void> {
    await fs.rm(this.resolve(key), { force: true });
  }

  async createDownloadUrl(input: { key: string; fileName: string; mimeType: string }) {
    const exp = Date.now() + env.downloadUrlTtlSeconds * 1000;
    const token = signDownloadTicket(
      {
        key: safeKey(input.key),
        fileName: input.fileName,
        mimeType: input.mimeType,
        exp,
      },
      env.downloadTokenSecret,
    );
    return {
      url: `${env.appPublicUrl}/api/documents/signed?token=${encodeURIComponent(token)}`,
      expiresAt: new Date(exp).toISOString(),
    };
  }
}

class S3Storage implements ObjectStorage {
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor() {
    if (!env.s3Bucket || !env.s3AccessKeyId || !env.s3SecretAccessKey) {
      throw new AppError(500, 'STORAGE_MISCONFIGURED', 'S3 storage is not fully configured');
    }
    this.bucket = env.s3Bucket;
    this.client = new S3Client({
      region: env.s3Region,
      endpoint: env.s3Endpoint,
      forcePathStyle: Boolean(env.s3Endpoint),
      credentials: {
        accessKeyId: env.s3AccessKeyId,
        secretAccessKey: env.s3SecretAccessKey,
      },
    });
  }

  async put(key: string, body: Buffer, mimeType: string): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: safeKey(key),
        Body: body,
        ContentType: mimeType,
      }),
    );
  }

  async get(key: string): Promise<Buffer> {
    const response = await this.client.send(
      new GetObjectCommand({ Bucket: this.bucket, Key: safeKey(key) }),
    );
    const bytes = await response.Body?.transformToByteArray();
    if (!bytes) throw new AppError(404, 'FILE_MISSING', 'Stored file is missing');
    return Buffer.from(bytes);
  }

  async delete(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: safeKey(key) }));
  }

  async createDownloadUrl(input: { key: string; fileName: string; mimeType: string }) {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: safeKey(input.key),
      ResponseContentType: input.mimeType,
      ResponseContentDisposition: `attachment; filename="${input.fileName.replace(/"/g, '')}"`,
    });
    const url = await getSignedUrl(this.client, command, { expiresIn: env.downloadUrlTtlSeconds });
    return {
      url,
      expiresAt: new Date(Date.now() + env.downloadUrlTtlSeconds * 1000).toISOString(),
    };
  }
}

let storage: ObjectStorage | null = null;

export function getStorage(): ObjectStorage {
  if (!storage) {
    if (env.storageDriver === 's3') {
      storage = new S3Storage();
    } else {
      const localRoot =
        env.isVercel && !env.storageLocalDir.startsWith('/tmp')
          ? '/tmp/pocketdocs-storage'
          : env.storageLocalDir;
      storage = new LocalStorage(path.resolve(localRoot));
    }
  }
  return storage;
}

export function buildStorageKey(userId: string, documentId: string, extension: string): string {
  return `${userId}/${documentId}.${extension}`;
}
