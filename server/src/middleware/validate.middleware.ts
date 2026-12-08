import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodType } from 'zod';
import { AppError } from '../utils/errors';

export function validate(schema: ZodType) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });
    if (!parsed.success) {
      const error = parsed.error;
      const details = error instanceof ZodError ? error.flatten() : error;
      next(new AppError(400, 'VALIDATION_ERROR', 'Request validation failed', details));
      return;
    }
    const data = parsed.data as { body?: unknown; query?: Record<string, unknown>; params?: Record<string, unknown> };
    if (data.body !== undefined) req.body = data.body;
    if (data.params !== undefined && req.params) {
      Object.assign(req.params, data.params);
    }
    next();
  };
}
