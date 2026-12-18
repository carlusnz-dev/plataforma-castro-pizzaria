import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { AuthError } from '../src/dominio/iam/errors.js';
import type { AuthService } from '../src/dominio/iam/ports.js';
import type { AuthPrincipal } from '../src/dominio/iam/types.js';
import { signCsrfToken } from '../src/infrastructure/iam/tokens.js';

const secret = 'synthetic-csrf-secret-with-enough-bytes';
const principal: AuthPrincipal = { user: { id: 'f221c6c1-432e-4d83-a7dc-bf8a6a8fb254', name: 'Usuário', username: 'user', email: 'user@example.invalid' }, establishment: { id: '8f8b7472-6594-437c-b9ea-3c30b9430dc8', name: 'Loja', slug: 'loja' }, role: 'OWNER', sessionId: 'a582403d-5875-4167-b754-30019620edbf', sessionExpiresAt: '2099-01-01T00:00:00.000Z' };
describe('transporte HTTP IAM', () => {
  const service = { login: vi.fn(), refresh: vi.fn(), logout: vi.fn(), verifyAccessToken: vi.fn(), me: vi.fn(), changePassword: vi.fn(), revokeSession: vi.fn(), sessionIdForRefresh: vi.fn() } satisfies AuthService;
  const app = createApp({ authService: service, allowedOrigins: ['http://localhost'], csrfSecret: secret, cookieSecure: false });
  beforeEach(() => { vi.resetAllMocks(); service.sessionIdForRefresh.mockResolvedValue(principal.sessionId); service.verifyAccessToken.mockResolvedValue(principal); service.logout.mockResolvedValue(undefined); });
  it('distingue ausência de sessão de CSRF inválido', async () => { const absent = await request(app).post('/api/auth/refresh').expect(401); expect(absent.body.error.code).toBe('UNAUTHENTICATED'); const invalid = await request(app).post('/api/auth/refresh').set('Cookie', ['castro_refresh=sample']).expect(403); expect(invalid.body.error.code).toBe('FORBIDDEN'); });
  it('limpa cookie órfão e responde sessão não autenticada', async () => { service.sessionIdForRefresh.mockResolvedValue(null); const response = await request(app).post('/api/auth/refresh').set('Cookie', ['castro_refresh=orphan']).expect(401); expect(response.body.error.code).toBe('UNAUTHENTICATED'); const header: unknown = response.headers['set-cookie']; expect(Array.isArray(header) && header.join(' ')).toContain('castro_refresh=;'); expect(Array.isArray(header) && header.join(' ')).toContain('castro_csrf=;'); });
  it('retorna mensagens específicas sem revelar a origem de credenciais inválidas', async () => { service.login.mockRejectedValue(new AuthError('INVALID_CREDENTIALS')); const result = await request(app).post('/api/auth/login').send({ identifier: 'user', password: 'wrong' }).expect(401); expect(result.body.error).toEqual({ code: 'INVALID_CREDENTIALS', message: 'Credenciais inválidas.' }); const missing = await request(app).get('/api/auth/me').expect(401); expect(missing.body.error.message).toBe('Sessão não autenticada ou expirada.'); });
  it('limpa cookies ao rejeitar refresh autenticado por CSRF', async () => { const csrf = signCsrfToken(principal.sessionId, secret); service.refresh.mockRejectedValue(new AuthError('UNAUTHENTICATED')); const response = await request(app).post('/api/auth/refresh').set('Cookie', ['castro_refresh=sample', `castro_csrf=${csrf}`]).set('X-CSRF-Token', csrf).expect(401); const header: unknown = response.headers['set-cookie']; expect(Array.isArray(header) && header.join(' ')).toContain('castro_refresh=;'); expect(Array.isArray(header) && header.join(' ')).toContain('castro_csrf=;'); });
  it('exige CSRF com cookie e aceita bearer validado sem cookie', async () => { await request(app).post('/api/auth/logout').expect(401); await request(app).post('/api/auth/logout').set('Cookie', ['castro_refresh=sample']).set('Authorization', 'Bearer valid').expect(403); expect(service.verifyAccessToken).not.toHaveBeenCalled(); await request(app).post('/api/auth/logout').set('Authorization', 'Bearer valid').expect(200); expect(service.verifyAccessToken).toHaveBeenCalledWith('valid'); expect(service.logout).toHaveBeenCalledOnce(); });
});
