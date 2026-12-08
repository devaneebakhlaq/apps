import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { listNotifications, markNotificationRead } from '../../services/assistant.service';
import { registerDevice } from '../../services/notification.service';
import type { AuthedRequest } from '../../types/express';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req, res, next) => {
  try {
    res.json({ data: await listNotifications((req as AuthedRequest).user.id) });
  } catch (error) {
    next(error);
  }
});

router.patch(
  '/:id/read',
  validate(z.object({ params: z.object({ id: z.string().uuid() }) })),
  async (req, res, next) => {
    try {
      const notification = await markNotificationRead((req as AuthedRequest).user.id, String(req.params.id));
      res.json({ notification });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/device-token',
  validate(
    z.object({
      body: z.object({
        expoPushToken: z.string().trim().min(10).max(300),
        deviceType: z.string().trim().max(40).optional(),
      }),
    }),
  ),
  async (req, res, next) => {
    try {
      const result = await registerDevice({
        userId: (req as AuthedRequest).user.id,
        expoPushToken: req.body.expoPushToken,
        deviceType: req.body.deviceType,
      });
      res.json(result);
    } catch (error) {
      next(error);
    }
  },
);

export default router;
