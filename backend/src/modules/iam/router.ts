import { Router } from 'express';
import { AuthMeResponseSchema, AuthTokenResponseSchema, ChangePasswordRequestSchema, EmptySuccessResponseSchema, LoginRequestSchema } from '@castro-pizzaria/contracts';
import { AuthError } from '../../dominio/iam/errors.js';
import type { AuthService } from '../../dominio/iam/ports.js';
import { clearAuthCookies, readCookie, refreshName, setAuthCookies } from './cookies.js';
import { bearer, requireAuth, requireCsrf, requireOrigin } from './middleware.js';
export interface IamDependencies { authService: AuthService; allowedOrigins: string[]; csrfSecret: string; cookieSecure: boolean; requireExplicitOrigin?: boolean }
export function createAuthRouter(deps: IamDependencies): Router {
  const router = Router(); const origin = requireOrigin(deps.allowedOrigins, deps.requireExplicitOrigin); const csrf = requireCsrf(deps.csrfSecret, deps.cookieSecure, deps.authService);
  router.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); res.set('Pragma', 'no-cache'); next(); });
  router.post('/login', origin, async (req, res) => { if (!req.is('application/json')) throw new AuthError('VALIDATION_ERROR'); const parsed = LoginRequestSchema.safeParse(req.body); if (!parsed.success) throw new AuthError('VALIDATION_ERROR'); const pair = await deps.authService.login({ ...parsed.data, ipAddress: req.ip, userAgent: req.get('User-Agent') }); setAuthCookies(res, pair, deps.csrfSecret, deps.cookieSecure); res.json(AuthTokenResponseSchema.parse({ data: { accessToken: pair.accessToken, accessTokenExpiresAt: pair.accessTokenExpiresAt, principal: pair.principal } })); });
  router.post('/refresh', origin, csrf, async (req, res) => { try { const pair = await deps.authService.refresh(readCookie(req, refreshName(deps.cookieSecure)) ?? '', { ipAddress: req.ip, userAgent: req.get('User-Agent') }); setAuthCookies(res, pair, deps.csrfSecret, deps.cookieSecure); res.json(AuthTokenResponseSchema.parse({ data: { accessToken: pair.accessToken, accessTokenExpiresAt: pair.accessTokenExpiresAt, principal: pair.principal } })); } catch (error) { if (error instanceof AuthError && error.code === 'UNAUTHENTICATED') clearAuthCookies(res, deps.cookieSecure); throw error; } });
  router.post('/logout', origin, (req, res, next) => { if (readCookie(req, refreshName(deps.cookieSecure))) return csrf(req, res, next); return requireAuth(deps.authService)(req, res, next); }, async (req, res) => { await deps.authService.logout({ refreshToken: readCookie(req, refreshName(deps.cookieSecure)), accessToken: bearer(req), ipAddress: req.ip, userAgent: req.get('User-Agent') }); clearAuthCookies(res, deps.cookieSecure); res.json(EmptySuccessResponseSchema.parse({ data: {} })); });
  router.post('/change-password', origin, requireAuth(deps.authService), async (req, res) => { const parsed = ChangePasswordRequestSchema.safeParse(req.body); if (!parsed.success) throw new AuthError('VALIDATION_ERROR'); await deps.authService.changePassword(req.auth!, parsed.data.currentPassword, parsed.data.newPassword, { ipAddress: req.ip, userAgent: req.get('User-Agent') }); clearAuthCookies(res, deps.cookieSecure); res.json(EmptySuccessResponseSchema.parse({ data: {} })); });
  router.get('/me', requireAuth(deps.authService), (req, res) => { res.json(AuthMeResponseSchema.parse({ data: { principal: req.auth } })); });
  return router;
}
