import express, { type ErrorRequestHandler, type Express } from 'express';
import { ApiErrorResponseSchema, HealthResponseSchema } from '@castro-pizzaria/contracts';
import { AuthError } from './dominio/iam/errors.js';
import { createAuthRouter, type IamDependencies } from './modules/iam/router.js';
export type AppDependencies = IamDependencies;
const statuses: Record<string, number> = { INVALID_CREDENTIALS: 401, UNAUTHENTICATED: 401, TOKEN_EXPIRED: 401, FORBIDDEN: 403, NOT_FOUND: 404, ESTABLISHMENT_REQUIRED: 409, VALIDATION_ERROR: 422, RATE_LIMITED: 429 };
const messages: Record<string, string> = { INVALID_CREDENTIALS: 'Credenciais inválidas.', UNAUTHENTICATED: 'Sessão não autenticada ou expirada.', TOKEN_EXPIRED: 'Token de acesso expirado.', FORBIDDEN: 'Acesso negado.', NOT_FOUND: 'Recurso não encontrado.', ESTABLISHMENT_REQUIRED: 'Informe o estabelecimento para continuar.', VALIDATION_ERROR: 'Dados inválidos na solicitação.', RATE_LIMITED: 'Muitas tentativas. Tente novamente mais tarde.', INVALID_JSON: 'JSON inválido.', PAYLOAD_TOO_LARGE: 'Requisição excede o tamanho permitido.', INTERNAL_ERROR: 'Erro interno do servidor.' };
const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  void _next;
  const type = typeof error === 'object' && error !== null && 'type' in error ? error.type : undefined;
  const code = error instanceof AuthError ? error.code : type === 'entity.parse.failed' ? 'INVALID_JSON' : type === 'entity.too.large' ? 'PAYLOAD_TOO_LARGE' : 'INTERNAL_ERROR';
  const status = statuses[code] ?? (code === 'INVALID_JSON' ? 400 : code === 'PAYLOAD_TOO_LARGE' ? 413 : 500);
  res.status(status).json(ApiErrorResponseSchema.parse({ error: { code, message: messages[code] ?? messages.INTERNAL_ERROR } }));
};
export function createApp(deps: AppDependencies): Express {
  const app = express(); app.disable('x-powered-by');
  app.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); res.set('Pragma', 'no-cache'); next(); });
  app.use(express.json({ limit: '64kb', strict: true }));
  app.get('/health', (_req, res) => { res.json(HealthResponseSchema.parse({ data: { status: 'ok' } })); });
  app.use('/api/auth', createAuthRouter(deps));
  app.use((_req, res) => { res.status(404).json(ApiErrorResponseSchema.parse({ error: { code: 'NOT_FOUND', message: 'Endpoint não encontrado.' } })); });
  app.use(errorHandler); return app;
}
