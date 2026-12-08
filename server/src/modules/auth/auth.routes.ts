import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { authMiddleware } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import {
  getMe,
  loginUser,
  logoutSession,
  refreshSession,
  registerUser,
  requestPasswordReset,
  resetPassword,
} from '../../services/auth.service';
import type { AuthedRequest } from '../../types/express';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

const passwordSchema = z.string().min(8).max(100);

router.post(
  '/register',
  authLimiter,
  validate(
    z.object({
      body: z
        .object({
          fullName: z.string().trim().min(2).max(120),
          email: z.string().trim().email().max(200),
          password: passwordSchema,
          confirmPassword: passwordSchema,
          timezone: z.string().trim().min(1).max(80).optional(),
        })
        .refine((value) => value.password === value.confirmPassword, {
          message: 'Passwords do not match',
          path: ['confirmPassword'],
        }),
    }),
  ),
  async (req, res, next) => {
    try {
      const result = await registerUser(req.body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/login',
  authLimiter,
  validate(
    z.object({
      body: z.object({
        email: z.string().trim().email(),
        password: z.string().min(1).max(100),
      }),
    }),
  ),
  async (req, res, next) => {
    try {
      res.json(await loginUser(req.body));
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/refresh',
  validate(z.object({ body: z.object({ refreshToken: z.string().min(10) }) })),
  async (req, res, next) => {
    try {
      res.json(await refreshSession(req.body.refreshToken));
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/logout',
  validate(z.object({ body: z.object({ refreshToken: z.string().min(10) }) })),
  async (req, res, next) => {
    try {
      await logoutSession(req.body.refreshToken);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/forgot-password',
  authLimiter,
  validate(z.object({ body: z.object({ email: z.string().trim().email() }) })),
  async (req, res, next) => {
    try {
      await requestPasswordReset(req.body.email);
      res.json({ message: 'If an account exists for that email, a reset link has been sent.' });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/reset-password',
  authLimiter,
  validate(
    z.object({
      body: z
        .object({
          token: z.string().min(10),
          password: passwordSchema,
          confirmPassword: passwordSchema,
        })
        .refine((value) => value.password === value.confirmPassword, {
          message: 'Passwords do not match',
          path: ['confirmPassword'],
        }),
    }),
  ),
  async (req, res, next) => {
    try {
      await resetPassword(req.body.token, req.body.password);
      res.json({ message: 'Password updated. You can sign in with the new password.' });
    } catch (error) {
      next(error);
    }
  },
);

router.get('/me', authMiddleware, async (req, res, next) => {
  try {
    const user = (req as AuthedRequest).user;
    res.json({ user: await getMe(user.id) });
  } catch (error) {
    next(error);
  }
});

export default router;
