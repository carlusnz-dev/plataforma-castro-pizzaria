import { timingSafeEqual } from 'node:crypto';
import type { Request, RequestHandler } from 'express';
import type { AuthPrincipal, Role } from '../../dominio/iam/types.js';
import type { AuthService } from '../../dominio/iam/ports.js';
import { AuthError } from '../../dominio/iam/errors.js';
import { verifyCsrfToken } from '../../infrastructure/iam/tokens.js';
import { clearAuthCookies, csrfName, readCookie, refreshName } from './cookies.js';
// Express expõe o ponto de extensão de Request como namespace global.
// eslint-disable-next-line @typescript-eslint/no-namespace
declare global { namespace Express { interface Request { auth?: AuthPrincipal } } }
export function requireOrigin(allowedOrigins: string[], requireExplicitOrigin = false): RequestHandler { return (req, res, next) => { const origin = req.get('Origin'); if ((origin && !allowedOrigins.includes(origin)) || (!origin && requireExplicitOrigin && !['GET', 'HEAD', 'OPTIONS'].includes(req.method))) { res.status(403).json({ error: { code: 'INVALID_ORIGIN', message: 'Origem inválida.' } }); return; } next(); }; }
export function requireCsrf(secret: string, secure: boolean, service: AuthService): RequestHandler { return async (req, res, next) => { const cookie = readCookie(req, csrfName(secure)); const header = req.get('X-CSRF-Token'); const raw = readCookie(req, refreshName(secure)); if (!raw) throw new AuthError('UNAUTHENTICATED'); const sid = await service.sessionIdForRefresh(raw); if (!sid) { clearAuthCookies(res, secure); throw new AuthError('UNAUTHENTICATED'); } const a = Buffer.from(cookie ?? ''); const b = Buffer.from(header ?? ''); if (!cookie || !header || a.length !== b.length || !timingSafeEqual(a, b) || !verifyCsrfToken(cookie, sid, secret)) { res.status(403).json({ error: { code: 'FORBIDDEN', message: 'CSRF inválido.' } }); return; } next(); }; }
export function bearer(req: Request): string | undefined { return /^Bearer (\S+)$/i.exec(req.get('Authorization') ?? '')?.[1]; }
export function requireAuth(service: AuthService): RequestHandler { return async (req, _res, next) => { const token = bearer(req); if (!token) throw new AuthError('UNAUTHENTICATED'); req.auth = await service.verifyAccessToken(token); next(); }; }
export function requireRoles(...roles: Role[]): RequestHandler { return (req, _res, next) => { if (!req.auth || !req.auth.roles.some(role => roles.includes(role))) return next(new AuthError('FORBIDDEN')); next(); }; }
export function requireEstablishmentAccess(resolveEstablishmentId: (req: Request) => string | Promise<string>): RequestHandler { return async (req, _res, next) => { if (!req.auth || await resolveEstablishmentId(req) !== req.auth.establishment.id) throw new AuthError('FORBIDDEN'); next(); }; }
