import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { changePassword, deleteAccount, storageUsage, updateProfile } from '../../services/user.service';
import { getMe } from '../../services/auth.service';
import type { AuthedRequest } from '../../types/express';

const router = Router();
router.use(authMiddleware);

router.get('/profile', async (req, res, next) => {
  try {
    res.json({ user: await getMe((req as AuthedRequest).user.id) });
  } catch (error) {
    next(error);
  }
});

router.patch(
  '/profile',
  validate(
    z.object({
      body: z.object({
        fullName: z.string().trim().min(2).max(120).optional(),
        timezone: z.string().trim().min(1).max(80).optional(),
        notificationsEnabled: z.boolean().optional(),
        avatarUrl: z.string().url().nullable().optional(),
      }),
    }),
  ),
  async (req, res, next) => {
    try {
      res.json({ user: await updateProfile((req as AuthedRequest).user.id, req.body) });
    } catch (error) {
      next(error);
    }
  },
);

router.patch(
  '/password',
  validate(
    z.object({
      body: z
        .object({
          currentPassword: z.string().min(1).max(100),
          newPassword: z.string().min(8).max(100),
          confirmPassword: z.string().min(8).max(100),
        })
        .refine((value) => value.newPassword === value.confirmPassword, {
          message: 'Passwords do not match',
          path: ['confirmPassword'],
        }),
    }),
  ),
  async (req, res, next) => {
    try {
      await changePassword((req as AuthedRequest).user.id, req.body.currentPassword, req.body.newPassword);
      res.json({ message: 'Password updated' });
    } catch (error) {
      next(error);
    }
  },
);

router.get('/storage', async (req, res, next) => {
  try {
    res.json(await storageUsage((req as AuthedRequest).user.id));
  } catch (error) {
    next(error);
  }
});

router.delete(
  '/account',
  validate(z.object({ body: z.object({ password: z.string().min(1).max(100) }) })),
  async (req, res, next) => {
    try {
      await deleteAccount((req as AuthedRequest).user.id, req.body.password);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
);

export default router;
