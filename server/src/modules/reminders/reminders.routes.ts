import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import {
  createCustomReminder,
  createPresetReminders,
  deleteReminder,
  listReminders,
  updateReminder,
} from '../../services/reminder.service';
import type { AuthedRequest } from '../../types/express';
import { AppError } from '../../utils/errors';

const router = Router();
router.use(authMiddleware);

const presetSchema = z.enum(['30_days', '15_days', '7_days', '1_day', 'on_date']);

router.get(
  '/',
  validate(
    z.object({
      query: z.object({
        upcoming: z.enum(['true', 'false']).optional(),
      }),
    }),
  ),
  async (req, res, next) => {
    try {
      const upcomingOnly = req.query.upcoming !== 'false';
      res.json({ data: await listReminders((req as AuthedRequest).user.id, upcomingOnly) });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/',
  validate(
    z.object({
      body: z.object({
        documentId: z.string().uuid(),
        presets: z.array(presetSchema).min(1).optional(),
        reminderDate: z.string().datetime({ offset: true }).optional(),
      }),
    }),
  ),
  async (req, res, next) => {
    try {
      const userId = (req as AuthedRequest).user.id;
      const { documentId, presets, reminderDate } = req.body;
      if (presets && presets.length > 0) {
        const created = await createPresetReminders(userId, documentId, presets);
        res.status(201).json({ data: created });
        return;
      }
      if (reminderDate) {
        const created = await createCustomReminder(userId, documentId, new Date(reminderDate));
        res.status(201).json({ data: [created] });
        return;
      }
      throw new AppError(400, 'VALIDATION_ERROR', 'Provide either presets or a custom reminderDate');
    } catch (error) {
      next(error);
    }
  },
);

router.patch(
  '/:id',
  validate(
    z.object({
      params: z.object({ id: z.string().uuid() }),
      body: z.object({
        reminderDate: z.string().datetime({ offset: true }),
      }),
    }),
  ),
  async (req, res, next) => {
    try {
      const reminder = await updateReminder(
        (req as AuthedRequest).user.id,
        String(req.params.id),
        new Date(req.body.reminderDate),
      );
      res.json({ reminder });
    } catch (error) {
      next(error);
    }
  },
);

router.delete(
  '/:id',
  validate(z.object({ params: z.object({ id: z.string().uuid() }) })),
  async (req, res, next) => {
    try {
      await deleteReminder((req as AuthedRequest).user.id, String(req.params.id));
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
);

export default router;
