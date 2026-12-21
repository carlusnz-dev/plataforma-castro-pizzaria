import express, { type ErrorRequestHandler, type Express } from 'express';
import { ApiErrorResponseSchema, HealthResponseSchema } from '@castro-pizzaria/contracts';
import { DomainError } from './dominio/errors.js';
import type { MenuRouters } from './modules/menu/router.js';
import type { TablesRouters } from './modules/tables/router.js';
import { createAuthRouter, type IamDependencies } from './modules/iam/router.js';
export type AppDependencies = IamDependencies & { menu?: MenuRouters; tables?: TablesRouters };
const statuses: Record<string, number> = { INVALID_CREDENTIALS: 401, UNAUTHENTICATED: 401, TOKEN_EXPIRED: 401, FORBIDDEN: 403, NOT_FOUND: 404, MENU_UNAVAILABLE: 404, TABLE_OCCUPIED: 409, TABLE_INACTIVE: 409, TABLE_LABEL_TAKEN: 409, TAB_VERSION_CONFLICT: 409, ESTABLISHMENT_REQUIRED: 409, VALIDATION_ERROR: 422, RATE_LIMITED: 429 };
const messages: Record<string, string> = { INVALID_CREDENTIALS: 'Credenciais inválidas.', UNAUTHENTICATED: 'Sessão não autenticada ou expirada.', TOKEN_EXPIRED: 'Token de acesso expirado.', FORBIDDEN: 'Acesso negado.', NOT_FOUND: 'Recurso não encontrado.', ESTABLISHMENT_REQUIRED: 'Informe o estabelecimento para continuar.', VALIDATION_ERROR: 'Dados inválidos na solicitação.', RATE_LIMITED: 'Muitas tentativas. Tente novamente mais tarde.', MENU_UNAVAILABLE: 'Cardápio indisponível.', TABLE_OCCUPIED: 'Mesa ocupada.', TABLE_INACTIVE: 'Mesa inativa.', TABLE_LABEL_TAKEN: 'Identificação da mesa já utilizada.', TAB_VERSION_CONFLICT: 'Comanda foi alterada.', INVALID_JSON: 'JSON inválido.', PAYLOAD_TOO_LARGE: 'Requisição excede o tamanho permitido.', INTERNAL_ERROR: 'Erro interno do servidor.' };
const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  void _next;
  const type = typeof error === 'object' && error !== null && 'type' in error ? error.type : undefined;
  const code = error instanceof DomainError ? error.code : type === 'entity.parse.failed' ? 'INVALID_JSON' : type === 'entity.too.large' ? 'PAYLOAD_TOO_LARGE' : 'INTERNAL_ERROR';
  const status = statuses[code] ?? (code === 'INVALID_JSON' ? 400 : code === 'PAYLOAD_TOO_LARGE' ? 413 : 500);
  res.status(status).json(ApiErrorResponseSchema.parse({ error: { code, message: messages[code] ?? messages.INTERNAL_ERROR } }));
};
export function createApp(deps: AppDependencies): Express {
  const app = express(); app.disable('x-powered-by');
  app.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); res.set('Pragma', 'no-cache'); next(); });
  app.use(express.json({ limit: '64kb', strict: true }));
  app.get('/health', (_req, res) => { res.json(HealthResponseSchema.parse({ data: { status: 'ok' } })); });
  app.use('/api/auth', createAuthRouter(deps));
  if (deps.menu) { app.use('/api/menu', deps.menu.internal); app.use('/api/public/menus', deps.menu.public); }
  if (deps.tables) { app.use('/api/tables', deps.tables.tables); app.use('/api/table-map', deps.tables.map); app.use('/api/tabs', deps.tables.tabs); }
  app.use((_req, res) => { res.status(404).json(ApiErrorResponseSchema.parse({ error: { code: 'NOT_FOUND', message: 'Endpoint não encontrado.' } })); });
  app.use(errorHandler); return app;
}
