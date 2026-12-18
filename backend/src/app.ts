import express, { type ErrorRequestHandler, type Express } from 'express';
import { z } from 'zod';

const healthResponseSchema = z.object({
  data: z.object({
    status: z.literal('ok'),
  }),
});

const errorHandler: ErrorRequestHandler = (_error: unknown, _req, res, _next) => {
  void _next;
  res.setHeader('Cache-Control', 'no-store');
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Erro interno do servidor.' },
  });
};

export function createApp(): Express {
  const app = express();
  app.disable('x-powered-by');

  app.get('/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json(healthResponseSchema.parse({ data: { status: 'ok' } }));
  });

  app.use((_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Endpoint não encontrado.' },
    });
  });

  app.use(errorHandler);

  return app;
}
