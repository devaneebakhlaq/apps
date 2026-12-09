import 'dotenv/config';

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable ${name}`);
  }
  return value;
}

function optional(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

export function assertNeonDatabaseUrl(url: string): void {
  let hostname = '';
  try {
    hostname = new URL(url).hostname;
  } catch {
    throw new Error('DATABASE_URL is not a valid connection URL');
  }
  if (!hostname.endsWith('.neon.tech')) {
    throw new Error(
      'DATABASE_URL must be a Neon PostgreSQL connection string (host ending in .neon.tech). Local databases are not supported.',
    );
  }
}

export const env = {
  get nodeEnv() {
    return process.env.NODE_ENV ?? 'development';
  },
  get isVercel() {
    return process.env.VERCEL === '1';
  },
  get isProduction() {
    return this.nodeEnv === 'production';
  },
  get databaseUrl() {
    const url = required('DATABASE_URL');
    assertNeonDatabaseUrl(url);
    return url;
  },
  get port() {
    return Number(process.env.PORT ?? 4000);
  },
  get corsOrigin() {
    return process.env.CORS_ORIGIN ?? '*';
  },
  get jwtAccessSecret() {
    return required('JWT_ACCESS_SECRET');
  },
  get jwtRefreshSecret() {
    return required('JWT_REFRESH_SECRET');
  },
  get jwtAccessTtl() {
    return process.env.JWT_ACCESS_TTL ?? '15m';
  },
  get jwtRefreshTtlDays() {
    const days = Number(process.env.JWT_REFRESH_TTL_DAYS ?? 30);
    return Number.isFinite(days) && days > 0 ? days : 30;
  },
  get resendApiKey() {
    return optional('RESEND_API_KEY');
  },
  get resendFrom() {
    return optional('RESEND_FROM');
  },
  get resetLinkBase() {
    return process.env.RESET_LINK_BASE ?? 'pocketdocs://reset-password';
  },
  get appPublicUrl() {
    return (process.env.APP_PUBLIC_URL ?? `http://localhost:${this.port}`).replace(/\/$/, '');
  },
  get geminiApiKey() {
    return optional('GEMINI_API_KEY');
  },
  get geminiModel() {
    return process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  },
  get storageDriver() {
    const driver = (process.env.STORAGE_DRIVER ?? 'local').toLowerCase();
    if (driver !== 'local' && driver !== 's3') {
      throw new Error('STORAGE_DRIVER must be local or s3');
    }
    return driver;
  },
  get storageLocalDir() {
    return process.env.STORAGE_LOCAL_DIR ?? './storage';
  },
  get downloadTokenSecret() {
    return required('DOWNLOAD_TOKEN_SECRET');
  },
  get downloadUrlTtlSeconds() {
    const seconds = Number(process.env.DOWNLOAD_URL_TTL_SECONDS ?? 300);
    return Number.isFinite(seconds) && seconds > 0 ? seconds : 300;
  },
  get s3Endpoint() {
    return optional('S3_ENDPOINT');
  },
  get s3Region() {
    return process.env.S3_REGION ?? 'auto';
  },
  get s3Bucket() {
    return optional('S3_BUCKET');
  },
  get s3AccessKeyId() {
    return optional('S3_ACCESS_KEY_ID');
  },
  get s3SecretAccessKey() {
    return optional('S3_SECRET_ACCESS_KEY');
  },
  get cronSecret() {
    return optional('CRON_SECRET');
  },
};

export function assertBootEnvironment(): void {
  env.databaseUrl;
  env.jwtAccessSecret;
  env.jwtRefreshSecret;
  env.downloadTokenSecret;
}
