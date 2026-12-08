# PocketDocs

PocketDocs is a personal document vault, AI extractor, and expiry reminder app built with an **Expo SDK 58** mobile client (`mobile/`) and an **Express + TypeScript** API (`server/`) backed exclusively by **Neon PostgreSQL**.

## Architecture

- **Mobile (`mobile/`)**: Expo SDK 58, Expo Router, TypeScript, NativeWind, Reanimated, Moti, FlashList, Bottom Sheet, SecureStore, Camera, Document/Image Picker, Expo Notifications.
- **Server (`server/`)**: Node.js, Express 5, TypeScript, Zod, Drizzle ORM (`@neondatabase/serverless`), Resend for password-reset email, Google Gemini (`@google/genai`) for structured document extraction/search/chat, `node-cron` + Postgres advisory lock for reminders, Expo Server SDK for push notifications, and pluggable private file storage (`local` HMAC-signed URLs or `s3`/Cloudflare R2).
- **Database**: Neon PostgreSQL only (`*.neon.tech`). The server exits on startup if `DATABASE_URL` is missing or not a Neon connection string.

## Quick Start

### 1. Neon PostgreSQL Setup

1. Create a Neon project and copy the **pooled** connection string (`postgresql://USER:PASSWORD@ep-xxxx-pooler.region.aws.neon.tech/neondb?sslmode=require`).
2. Configure `server/.env` from `server/.env.example`:
   ```bash
   cp server/.env.example server/.env
   ```
3. Set required secrets in `server/.env`:
   - `DATABASE_URL` (Neon pooled URL)
   - `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `DOWNLOAD_TOKEN_SECRET` (long random strings)
   - `RESEND_API_KEY` and `RESEND_FROM` (required for `POST /api/auth/forgot-password`)
   - `GEMINI_API_KEY` and `GEMINI_MODEL` (default `gemini-3.5-flash-lite`; required for AI extraction, summaries, smart search, and assistant chat)
4. Install dependencies, run migrations (which also creates the `search_vector` GIN full-text column/index and seeds the 8 system categories):
   ```bash
   cd server
   npm install
   npm run db:migrate
   npm run dev
   ```

### 2. Resend Setup (Password Reset)

- Create an API key in [Resend](https://resend.com) and verify your sending domain.
- Set `RESEND_API_KEY`, `RESEND_FROM` (e.g. `"PocketDocs <noreply@yourdomain.com>"`), and `RESET_LINK_BASE` (default `pocketdocs://reset-password`).
- `POST /api/auth/forgot-password` emails a 30-minute single-use reset link and never returns the token in the HTTP response.

### 3. Storage Drivers

Document bytes are never stored in Neon PostgreSQL.

- **Local (`STORAGE_DRIVER=local`)**: Stores encrypted/private files under `STORAGE_LOCAL_DIR` (`./storage`, gitignored) and serves them only via short-lived HMAC-signed `/api/documents/signed?token=...` URLs.
- **S3 / Cloudflare R2 (`STORAGE_DRIVER=s3`)**: Set `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY` to issue short-lived presigned download URLs.

### 4. Mobile App (Expo SDK 58)

1. Configure `mobile/.env` from `mobile/.env.example`:
   ```bash
   cp mobile/.env.example mobile/.env
   ```
   Set `EXPO_PUBLIC_API_URL` (use your machine's LAN IP when running on a physical device).
2. Install and start:
   ```bash
   cd mobile
   npm install
   npx expo start
   ```

### 5. Building with EAS

```bash
cd mobile
npx eas-cli@latest build --profile development --platform all
npx eas-cli@latest build --profile production --platform all
```

## Verification Commands

```bash
# Server typecheck, build, and tests
cd server
npm run typecheck
npm run build
npm test

# Mobile typecheck
cd mobile
npm run typecheck
```
