import type { Request, Response } from 'express';

type Handler = (req: Request, res: Response) => void;

let appHandler: Handler | null = null;
let bootError: string | null = null;

async function ensureAppHandler(): Promise<void> {
  if (appHandler || bootError) return;
  try {
    const mod = await import('../src/app');
    appHandler = mod.createApp();
  } catch (error) {
    bootError = error instanceof Error ? `${error.name}: ${error.message}` : 'Unknown startup error';
    console.error('API bootstrap failed:', error);
  }
}

export default async function handler(req: Request, res: Response): Promise<void> {
  await ensureAppHandler();

  if (!appHandler) {
    res.status(500).json({
      code: 'BOOT_FAILED',
      message: bootError ?? 'Application failed to initialize',
    });
    return;
  }

  await new Promise<void>((resolve) => {
    const done = () => {
      res.off('finish', done);
      res.off('close', done);
      resolve();
    };
    res.once('finish', done);
    res.once('close', done);
    appHandler!(req, res);
  });
}
