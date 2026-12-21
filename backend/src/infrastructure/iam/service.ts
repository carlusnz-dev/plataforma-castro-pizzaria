import type { Prisma, PrismaClient, AuthEventType } from '@prisma/client';
import { AuthError } from '../../dominio/iam/errors.js';
import type { AuthService, Clock, LoginRateLimiter } from '../../dominio/iam/ports.js';
import type { AuthPrincipal, AuthTokenPair, AuditContext } from '../../dominio/iam/types.js';
import { computeAccessTokenExpiresAt, normalizeIdentifier, normalizeSlug, sanitizeIpAddress, sanitizeUserAgent, SESSION_ABSOLUTE_TTL_MS, validateNewPassword } from '../../dominio/iam/policy.js';
import { signAccessToken, verifyJwt } from './jwt.js';
import { hashPassword, verifyPassword } from './password.js';
import { createSyntheticHash } from './synthetic-hash.js';
import { generateRefreshToken, hashRefreshToken } from './tokens.js';

type Tx = Prisma.TransactionClient;
const sessionInclude = { membership: { include: { user: true, establishment: true, roles: { orderBy: { role: 'asc' } } } } } as const;
type FullSession = Prisma.SessionGetPayload<{ include: typeof sessionInclude }>;
const unauthenticated = (): never => { throw new AuthError('UNAUTHENTICATED'); };
const validRaw = (token: string) => /^[A-Za-z0-9_-]{43}$/.test(token);
function principalOf(s: FullSession): AuthPrincipal { const { user, establishment, roles } = s.membership; return { user: { id: user.id, name: user.name, username: user.username, email: user.email }, establishment: { id: establishment.id, name: establishment.name, slug: establishment.slug }, roles: roles.map(item => item.role), sessionId: s.id, sessionExpiresAt: s.expiresAt.toISOString() }; }
function activeState(s: FullSession, now: Date): boolean { return !s.revokedAt && s.expiresAt > now && s.membership.isActive && s.membership.roles.length > 0 && s.membership.user.isActive && s.membership.establishment.isActive; }
function active(s: FullSession | null, now: Date): s is FullSession { return !!s && activeState(s, now); }

export function createAuthService({ prisma, jwtSecret, rateLimiter, clock = { now: () => new Date() } }: { prisma: PrismaClient; jwtSecret: string; rateLimiter: LoginRateLimiter; clock?: Clock }): AuthService {
  const synthetic = createSyntheticHash();
  const transaction = <T>(fn: (tx: Tx) => Promise<T>, lockKey?: string) => prisma.$transaction(async tx => { if (lockKey) await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))::text`; return fn(tx); }, { timeout: 60000, maxWait: 60000 });
  const audit = (tx: Tx, event: AuthEventType, context: AuditContext = {}, userId?: string, sessionId?: string) => tx.authEvent.create({ data: { event, userId: userId ?? null, sessionId: sessionId ?? null, ipAddress: sanitizeIpAddress(context.ipAddress), userAgent: sanitizeUserAgent(context.userAgent) } });
  async function issue(tx: Tx, session: FullSession, now: Date): Promise<AuthTokenPair> { const refreshToken = generateRefreshToken(); await tx.refreshToken.create({ data: { sessionId: session.id, tokenHash: hashRefreshToken(refreshToken), expiresAt: session.expiresAt } }); const principal = principalOf(session); const expires = computeAccessTokenExpiresAt(now, session.expiresAt); return { accessToken: await signAccessToken(principal, expires, jwtSecret, clock), accessTokenExpiresAt: new Date(Math.floor(expires.getTime() / 1000) * 1000).toISOString(), refreshToken, principal }; }
  async function revoke(tx: Tx, sessionId: string, now: Date) { await tx.session.updateMany({ where: { id: sessionId, revokedAt: null }, data: { revokedAt: now } }); await tx.refreshToken.updateMany({ where: { sessionId, revokedAt: null }, data: { revokedAt: now } }); }
  async function current(tx: Tx, p: AuthPrincipal, now: Date) { const s = await tx.session.findUnique({ where: { id: p.sessionId }, include: sessionInclude }); if (!active(s, now) || s.userId !== p.user.id || s.establishmentId !== p.establishment.id) return unauthenticated(); return s; }
  const service: AuthService = {
    async login(input) {
      let identifier: string; try { identifier = normalizeIdentifier(input.identifier); } catch { identifier = '<invalid>'; }
      let slug: string | undefined; try { slug = input.establishmentSlug === undefined ? undefined : normalizeSlug(input.establishmentSlug); } catch { slug = '<invalid>'; }
      const ip = input.ipAddress ?? ''; const context = input;
      if (rateLimiter.isBlocked(ip, identifier)) { await audit(prisma, 'LOGIN_FAILED', context); throw new AuthError('RATE_LIMITED'); }
      const user = identifier === '<invalid>' ? null : await prisma.user.findUnique({ where: identifier.includes('@') ? { email: identifier } : { username: identifier }, include: { memberships: { include: { establishment: true, roles: true } } } });
      const correct = await verifyPassword(user?.passwordHash ?? await synthetic(), input.password);
      return transaction(async tx => {
        if (user) await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${user.id}::uuid FOR UPDATE`;
        const refreshed = user && await tx.user.findUnique({ where: { id: user.id }, include: { memberships: { include: { establishment: true, roles: true } } } });
        const memberships = refreshed?.memberships.filter(m => m.isActive && m.establishment.isActive && m.roles.length > 0) ?? [];
        const selected = slug ? memberships.find(m => m.establishment.slug === slug) : memberships.length === 1 ? memberships[0] : undefined;
        if (!correct || !refreshed?.isActive || refreshed.passwordHash !== user?.passwordHash || !memberships.length || (slug && !selected)) { rateLimiter.failure(ip, identifier); await audit(tx, 'LOGIN_FAILED', context, refreshed?.id); return null; }
        if (!selected) return 'establishment-required' as const;
        rateLimiter.reset(ip, identifier); const now = clock.now();
        const session = await tx.session.create({ data: { userId: refreshed.id, establishmentId: selected.establishmentId, expiresAt: new Date(now.getTime() + SESSION_ABSOLUTE_TTL_MS), lastActivityAt: now }, include: sessionInclude });
        if (!activeState(session, now)) { await tx.session.delete({ where: { id: session.id } }); await audit(tx, 'LOGIN_FAILED', context, refreshed.id); return null; }
        const result = await issue(tx, session, now); await audit(tx, 'LOGIN_SUCCESS', context, refreshed.id, session.id); return result;
      }).then(result => { if (result === null) throw new AuthError('INVALID_CREDENTIALS'); if (result === 'establishment-required') throw new AuthError('ESTABLISHMENT_REQUIRED'); return result; });
    },
    async refresh(raw, context) {
      if (!validRaw(raw)) return unauthenticated();
      const tokenHash = hashRefreshToken(raw); const initial = await prisma.refreshToken.findUnique({ where: { tokenHash }, select: { sessionId: true } }); if (!initial) return unauthenticated();
      const result = await transaction(async tx => { const token = await tx.refreshToken.findUnique({ where: { tokenHash }, include: { session: { include: sessionInclude } } }); if (!token || token.sessionId !== initial.sessionId) return null; const now = clock.now();
        if (token.usedAt || token.revokedAt) { await revoke(tx, token.sessionId, now); await audit(tx, 'TOKEN_REUSE_DETECTED', context, token.session.userId, token.sessionId); await audit(tx, 'SESSION_REVOKED', context, token.session.userId, token.sessionId); return null; }
        if (!active(token.session, now) || token.expiresAt <= now) return null;
        const updated = await tx.refreshToken.updateMany({ where: { id: token.id, usedAt: null, revokedAt: null }, data: { usedAt: now } }); if (updated.count !== 1) return null;
        await tx.session.update({ where: { id: token.sessionId }, data: { lastActivityAt: now } }); const pair = await issue(tx, token.session, now); await audit(tx, 'TOKEN_REFRESH', context, token.session.userId, token.sessionId); return pair;
      }, `session:${initial.sessionId}`); return result ?? unauthenticated();
    },
    async sessionIdForRefresh(raw) { if (!validRaw(raw)) return null; return (await prisma.refreshToken.findUnique({ where: { tokenHash: hashRefreshToken(raw) }, select: { sessionId: true } }))?.sessionId ?? null; },
    async verifyAccessToken(token) { const claims = await verifyJwt(token, jwtSecret, clock); const s = await prisma.session.findUnique({ where: { id: claims.sessionId }, include: sessionInclude }); if (!active(s, clock.now()) || s.userId !== claims.userId || s.establishmentId !== claims.establishmentId) return unauthenticated(); return principalOf(s); },
    async me(token) { return service.verifyAccessToken(token); },
    async logout(input) { let sessionId = input.refreshToken ? await service.sessionIdForRefresh(input.refreshToken) : null; if (!sessionId && input.accessToken) { try { sessionId = (await service.verifyAccessToken(input.accessToken)).sessionId; } catch { /* logout remains idempotent */ } } if (!sessionId) return; await transaction(async tx => { const s = await tx.session.findUnique({ where: { id: sessionId! } }); if (!s || s.revokedAt) return; await revoke(tx, s.id, clock.now()); await audit(tx, 'LOGOUT', input, s.userId, s.id); }, `session:${sessionId}`); },
    async changePassword(p, oldPassword, newPassword, context) { validateNewPassword(newPassword, oldPassword); const initial = await current(prisma, p, clock.now()); const initialHash = initial.membership.user.passwordHash; if (!await verifyPassword(initialHash, oldPassword)) throw new AuthError('INVALID_CREDENTIALS'); const hash = await hashPassword(newPassword); await transaction(async tx => { const now = clock.now(); const s = await current(tx, p, now); if (s.membership.user.passwordHash !== initialHash) return unauthenticated(); await tx.user.update({ where: { id: s.userId }, data: { passwordHash: hash } }); const sessions = await tx.session.findMany({ where: { userId: s.userId, revokedAt: null }, select: { id: true }, orderBy: { id: 'asc' } }); for (const item of sessions) { const key = `session:${item.id}`; await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${key}))::text`; await revoke(tx, item.id, now); await audit(tx, 'SESSION_REVOKED', context, s.userId, item.id); } await audit(tx, 'PASSWORD_CHANGED', context, s.userId, s.id); }, `user:${initial.userId}`); },
    async revokeSession(actor, sessionId, context) { await transaction(async tx => { const now = clock.now(); const actual = await current(tx, actor, now); const target = await tx.session.findUnique({ where: { id: sessionId } }); if (!target || target.establishmentId !== actual.establishmentId) throw new AuthError('NOT_FOUND'); if (target.userId !== actual.userId && !actual.membership.roles.some(item => item.role === 'OWNER' || item.role === 'ADMIN')) throw new AuthError('FORBIDDEN'); if (!target.revokedAt) { await revoke(tx, target.id, now); await audit(tx, 'SESSION_REVOKED', context, target.userId, target.id); } }, `session:${sessionId}`); },
  }; return service;
}
