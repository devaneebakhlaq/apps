import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { createCategory, deleteCategory, listCategories, updateCategory } from '../../services/category.service';
import type { AuthedRequest } from '../../types/express';

const router = Router();
router.use(authMiddleware);

const color = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

router.get('/', async (req, res, next) => {
  try {
    res.json({ data: await listCategories((req as AuthedRequest).user.id) });
  } catch (error) {
    next(error);
  }
});

router.post(
  '/',
  validate(
    z.object({
      body: z.object({
        name: z.string().trim().min(2).max(80),
        icon: z.string().trim().min(1).max(40).optional(),
        color: color.optional(),
      }),
    }),
  ),
  async (req, res, next) => {
    try {
      res.status(201).json({ category: await createCategory((req as AuthedRequest).user.id, req.body) });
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
        name: z.string().trim().min(2).max(80).optional(),
        icon: z.string().trim().min(1).max(40).optional(),
        color: color.optional(),
      }),
    }),
  ),
  async (req, res, next) => {
    try {
      res.json({
        category: await updateCategory((req as AuthedRequest).user.id, String(req.params.id), req.body),
      });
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
      await deleteCategory((req as AuthedRequest).user.id, String(req.params.id));
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
);

export default router;
