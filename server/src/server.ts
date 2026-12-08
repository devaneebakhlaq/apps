import { createApp } from './app';
import { pool } from './config/database';
import { assertBootEnvironment, env } from './config/env';
import { seedSystemCategories } from './db/seed';
import { startReminderJob, stopReminderJob } from './jobs/reminder.job';
import { recoverStuckProcessing } from './services/document-processing.service';

async function bootstrap(): Promise<void> {
  assertBootEnvironment();

  const app = createApp();
  await seedSystemCategories();
  await recoverStuckProcessing();
  startReminderJob();

  const server = app.listen(env.port, () => {
    console.log(`PocketDocs API listening on port ${env.port}`);
  });

  const shutdown = async () => {
    stopReminderJob();
    server.close(async () => {
      await pool.end().catch(() => undefined);
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}

bootstrap().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Server failed to start';
  console.error(message);
  process.exit(1);
});
