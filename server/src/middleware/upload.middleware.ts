import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { AppError } from '../utils/errors';

const ALLOWED = new Set(['application/pdf', 'image/jpeg', 'image/jpg', 'image/png']);

function fileFilter(
  _req: Request,
  file: Express.Multer.File,
  callback: multer.FileFilterCallback,
): void {
  if (!ALLOWED.has(file.mimetype)) {
    callback(new AppError(400, 'INVALID_FILE', 'Only PDF, JPG, and PNG files are allowed'));
    return;
  }
  callback(null, true);
}

export const uploadSingle = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 1 },
  fileFilter,
}).single('file');

export const uploadPages = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 20 },
  fileFilter,
}).array('pages', 20);

export function handleUpload(middleware: (req: Request, res: Response, next: NextFunction) => void) {
  return (req: Request, res: Response, next: NextFunction): void => {
    middleware(req, res, (error: unknown) => {
      if (!error) {
        next();
        return;
      }
      if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          next(new AppError(400, 'FILE_TOO_LARGE', 'Files must be 20 MB or smaller'));
          return;
        }
        next(new AppError(400, 'UPLOAD_ERROR', error.message));
        return;
      }
      next(error);
    });
  };
}
