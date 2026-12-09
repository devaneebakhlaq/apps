import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { pool } from './config/database';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import aiRoutes from './modules/ai/ai.routes';
import authRoutes from './modules/auth/auth.routes';
import categoriesRoutes from './modules/categories/categories.routes';
import documentsRoutes from './modules/documents/documents.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import remindersRoutes from './modules/reminders/reminders.routes';
import usersRoutes from './modules/users/users.routes';
import { startReminderJob } from './jobs/reminder.job';
import { recoverStuckProcessing } from './services/document-processing.service';
import { dispatchDueReminders } from './services/reminder.service';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin:
        env.corsOrigin === '*'
          ? true
          : env.corsOrigin
              .split(',')
              .map((item) => item.trim())
              .filter(Boolean),
    }),
  );
  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      limit: 240,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.json({ name: 'PocketDocs API', status: 'ok', health: '/api/health' });
  });

  app.get('/api/health', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok', database: 'neon' });
    } catch {
      res.status(503).json({ status: 'degraded', database: 'unreachable' });
    }
  });

  app.get('/api/internal/cron/reminders', async (req, res, next) => {
    try {
      const expected = env.cronSecret;
      if (!expected) {
        res.status(503).json({ code: 'CRON_DISABLED', message: 'CRON_SECRET is not configured' });
        return;
      }

      const auth = req.header('authorization');
      if (auth !== `Bearer ${expected}`) {
        res.status(401).json({ code: 'UNAUTHORIZED', message: 'Invalid cron authorization' });
        return;
      }

      const sent = await dispatchDueReminders();
      await recoverStuckProcessing();
      res.json({ status: 'ok', remindersSent: sent });
    } catch (error) {
      next(error);
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', usersRoutes);
  app.use('/api/categories', categoriesRoutes);
  app.use('/api/documents', documentsRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/reminders', remindersRoutes);
  app.use('/api/notifications', notificationsRoutes);

  if (!env.isVercel) {
    startReminderJob();
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
