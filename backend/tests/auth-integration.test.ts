import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import express, { type ErrorRequestHandler } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createAuthService } from '../src/infrastructure/iam/service.js';
import { hashPassword } from '../src/infrastructure/iam/password.js';
import { InMemoryLoginRateLimiter } from '../src/infrastructure/iam/rate-limiter.js';
import { requireAuth, requireEstablishmentAccess, requireRoles } from '../src/modules/iam/middleware.js';
import { AuthError } from '../src/dominio/iam/errors.js';
import { replaceMembershipRoles } from '../prisma/seeds/iam.js';
import { createMenuRouters } from '../src/modules/menu/router.js';
import { createTablesRouters } from '../src/modules/tables/router.js';

const url = process.env.DATABASE_URL;
function assertTestDatabase(value: string): string { let parsed: URL; try { parsed = new URL(value); } catch { throw new Error('DATABASE_URL de teste inválida.'); } const name = decodeURIComponent(parsed.pathname.slice(1)); if (!['postgres:', 'postgresql:'].includes(parsed.protocol) || !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) || !/test$/i.test(name) || name.includes('/') || parsed.search || parsed.hash) throw new Error('A integração exige PostgreSQL local em banco cujo nome termina em test.'); return value; }
if (url) assertTestDatabase(url);
const origin = 'http://127.0.0.1:5173'; const secret = `${randomUUID()}${randomUUID()}`; const password = randomUUID(); const nextPassword = randomUUID();
describe.skipIf(!url)('autenticação PostgreSQL e HTTP', () => {
  const suffix = randomUUID().replaceAll('-', ''); const username = `user-${suffix}`; const email = `${username}@example.invalid`; const slugA = `a-${suffix}`; const slugB = `b-${suffix}`;
  const userId = randomUUID(); const waiterId = randomUUID(); const waiterName = `waiter-${suffix}`; const a = randomUUID(); const b = randomUUID(); let db: PrismaClient; let now = new Date();
  const clock = { now: () => now }; const limiter = new InMemoryLoginRateLimiter(clock); let service: ReturnType<typeof createAuthService>; let app: ReturnType<typeof createApp>;
  beforeAll(async () => { db = new PrismaClient({ adapter: new PrismaPg({ connectionString: assertTestDatabase(url!) }) }); service = createAuthService({ prisma: db, jwtSecret: `${randomUUID()}${randomUUID()}`, rateLimiter: limiter, clock }); const moduleContext = { prisma: db, authService: service, allowedOrigins: [origin], requireExplicitOrigin: false }; app = createApp({ authService: service, allowedOrigins: [origin], csrfSecret: secret, cookieSecure: false, menu: createMenuRouters(moduleContext), tables: createTablesRouters(moduleContext) }); const hash = await hashPassword(password); await db.establishment.createMany({ data: [{ id: a, name: 'A', slug: slugA }, { id: b, name: 'B', slug: slugB }] }); await db.user.createMany({ data: [{ id: userId, name: 'Usuário sintético', username, email, passwordHash: hash }, { id: waiterId, name: 'Garçom sintético', username: waiterName, email: `${waiterName}@example.invalid`, passwordHash: hash }] }); for (const [uid, eid, role] of [[userId, a, 'OWNER'], [userId, b, 'WAITER'], [waiterId, a, 'WAITER']] as const) await db.membership.create({ data: { userId: uid, establishmentId: eid, roles: { create: { role } } } }); });
  afterAll(async () => { if (!db) return; const users = [userId, waiterId]; const sessions = await db.session.findMany({ where: { userId: { in: users } }, select: { id: true } }); const ids = sessions.map(s => s.id); await db.authEvent.deleteMany({ where: { OR: [{ userId: { in: users } }, { sessionId: { in: ids } }, { userAgent: suffix }] } }); await db.refreshToken.deleteMany({ where: { sessionId: { in: ids } } }); await db.session.deleteMany({ where: { userId: { in: users } } }); await db.membershipRoleAssignment.deleteMany({ where: { membership: { userId: { in: users } } } }); await db.membership.deleteMany({ where: { userId: { in: users } } }); await db.user.deleteMany({ where: { id: { in: users } } }); await db.establishment.deleteMany({ where: { id: { in: [a, b] } } }); await db.$disconnect(); });
  function cookieHeader(response: request.Response): string { const value: unknown = response.headers['set-cookie']; return Array.isArray(value) ? value.join(' ') : String(value ?? ''); }
  async function loginHttp(selectedSlug = slugA) { return request(app).post('/api/auth/login').set('Origin', origin).send({ identifier: username, password, establishmentSlug: selectedSlug }).expect(200); }
  function cookies(response: request.Response): { headers: string[]; csrf: string; refresh: string } { const raw = response.headers['set-cookie']; if (!Array.isArray(raw)) throw new Error('Cookies ausentes'); const headers = (raw as string[]).map(value => value.split(';')[0]!); const csrf = headers.find(value => value.startsWith('castro_csrf='))?.slice('castro_csrf='.length); const refresh = headers.find(value => value.startsWith('castro_refresh=')); if (!csrf || !refresh) throw new Error('Cookies incompletos'); return { headers, csrf, refresh }; }
  it('normaliza login, exige seleção após senha válida e protege respostas', async () => { const ambiguous = await request(app).post('/api/auth/login').set('Origin', origin).send({ identifier: ` ${username.toUpperCase()} `, password }); expect(ambiguous.status).toBe(409); const login = await request(app).post('/api/auth/login').set('Origin', origin).send({ identifier: ` ${email.toUpperCase()} `, password, establishmentSlug: slugA }); expect(login.status).toBe(200); expect(login.headers['cache-control']).toBe('no-store'); const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.data.accessToken}`); expect(me.body.data.principal.establishment.id).toBe(a); expect((await request(app).post('/api/auth/refresh').set('Origin', origin)).status).toBe(401); expect((await request(app).post('/api/auth/login').set('Origin', 'http://invalid.example').send({ identifier: username, password })).status).toBe(403); });
  it('atualiza papéis por vínculo em cada requisição e nega vínculo sem papel', async () => {
    const membership = await db.membership.findUniqueOrThrow({ where: { userId_establishmentId: { userId, establishmentId: a } } });
    const first = await service.login({ identifier: username, password, establishmentSlug: slugA });
    const second = await service.login({ identifier: username, password, establishmentSlug: slugB });
    try {
      await db.membershipRoleAssignment.create({ data: { membershipId: membership.id, role: 'CASHIER' } });
      expect((await service.verifyAccessToken(first.accessToken)).roles).toEqual(['OWNER', 'CASHIER']);
      const protectedApp = express();
      protectedApp.get('/owner', requireAuth(service), requireRoles('OWNER'), (_req, res) => { res.sendStatus(200); });
      protectedApp.get('/cashier', requireAuth(service), requireRoles('CASHIER'), (_req, res) => { res.sendStatus(200); });
      const handleError: ErrorRequestHandler = (error: unknown, _req, res, _next) => { void _next; res.status(error instanceof AuthError && error.code === 'UNAUTHENTICATED' ? 401 : 403).json({ error: { code: error instanceof AuthError ? error.code : 'INTERNAL_ERROR' } }); };
      protectedApp.use(handleError);
      await request(protectedApp).get('/owner').set('Authorization', `Bearer ${first.accessToken}`).expect(200);
      await request(protectedApp).get('/cashier').set('Authorization', `Bearer ${first.accessToken}`).expect(200);
      expect((await service.verifyAccessToken(second.accessToken)).roles).toEqual(['WAITER']);
      await db.membershipRoleAssignment.deleteMany({ where: { membershipId: membership.id, role: 'OWNER' } });
      expect((await service.verifyAccessToken(first.accessToken)).roles).toEqual(['CASHIER']);
      await request(protectedApp).get('/owner').set('Authorization', `Bearer ${first.accessToken}`).expect(403);
      await request(protectedApp).get('/cashier').set('Authorization', `Bearer ${first.accessToken}`).expect(200);
      await db.membershipRoleAssignment.deleteMany({ where: { membershipId: membership.id } });
      await expect(service.verifyAccessToken(first.accessToken)).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
      await expect(service.login({ identifier: username, password, establishmentSlug: slugA })).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    } finally {
      await db.membershipRoleAssignment.deleteMany({ where: { membershipId: membership.id } });
      await db.membershipRoleAssignment.create({ data: { membershipId: membership.id, role: 'OWNER' } });
    }
  });
  it('reconcilia os papéis declarados no seed, inclusive ao trocar o papel', async () => {
    const membership = await db.membership.findUniqueOrThrow({ where: { userId_establishmentId: { userId, establishmentId: a } } });
    try {
      await db.$transaction(tx => replaceMembershipRoles(tx, membership.id, ['ADMIN']));
      expect((await db.membershipRoleAssignment.findMany({ where: { membershipId: membership.id } })).map(row => row.role)).toEqual(['ADMIN']);
      await db.$transaction(tx => replaceMembershipRoles(tx, membership.id, ['WAITER', 'CASHIER']));
      await db.$transaction(tx => replaceMembershipRoles(tx, membership.id, ['WAITER', 'CASHIER']));
      expect((await db.membershipRoleAssignment.findMany({ where: { membershipId: membership.id } })).map(row => row.role).sort()).toEqual(['CASHIER', 'WAITER']);
    } finally { await db.$transaction(tx => replaceMembershipRoles(tx, membership.id, ['OWNER'])); }
  });
  it('revoga a família quando refresh é reutilizado', async () => { const pair = await service.login({ identifier: username, password, establishmentSlug: slugA }); const rotated = await service.refresh(pair.refreshToken); await expect(service.refresh(pair.refreshToken)).rejects.toMatchObject({ code: 'UNAUTHENTICATED' }); await expect(service.verifyAccessToken(rotated.accessToken)).rejects.toMatchObject({ code: 'UNAUTHENTICATED' }); const events = await db.authEvent.findMany({ where: { sessionId: pair.principal.sessionId } }); expect(events.map(event => event.event)).toEqual(expect.arrayContaining(['TOKEN_REUSE_DETECTED', 'SESSION_REVOKED'])); expect(JSON.stringify(events)).not.toContain(pair.refreshToken); expect(JSON.stringify(events)).not.toContain(password); });
  it('serializa rotações concorrentes e revoga a sessão ao detectar reuso', async () => { const pair = await service.login({ identifier: username, password, establishmentSlug: slugA }); const outcomes = await Promise.allSettled([service.refresh(pair.refreshToken), service.refresh(pair.refreshToken)]); expect(outcomes.filter(result => result.status === 'fulfilled')).toHaveLength(1); expect(outcomes.filter(result => result.status === 'rejected')).toHaveLength(1); expect(await db.refreshToken.count({ where: { sessionId: pair.principal.sessionId, usedAt: null, revokedAt: null } })).toBe(0); expect((await db.session.findUniqueOrThrow({ where: { id: pair.principal.sessionId } })).revokedAt).not.toBeNull(); });
  it('revoga sessões no logout e rejeita usuário, vínculo e estabelecimento inativos', async () => { const pair = await service.login({ identifier: username, password, establishmentSlug: slugA }); await service.logout({ refreshToken: pair.refreshToken }); await expect(service.verifyAccessToken(pair.accessToken)).rejects.toMatchObject({ code: 'UNAUTHENTICATED' }); expect(await db.authEvent.count({ where: { sessionId: pair.principal.sessionId, event: 'LOGOUT' } })).toBe(1); for (const kind of ['user', 'membership', 'establishment'] as const) { const next = await service.login({ identifier: username, password, establishmentSlug: slugA }); if (kind === 'user') await db.user.update({ where: { id: userId }, data: { isActive: false } }); if (kind === 'membership') await db.membership.update({ where: { userId_establishmentId: { userId, establishmentId: a } }, data: { isActive: false } }); if (kind === 'establishment') await db.establishment.update({ where: { id: a }, data: { isActive: false } }); await expect(service.verifyAccessToken(next.accessToken)).rejects.toMatchObject({ code: 'UNAUTHENTICATED' }); await expect(service.refresh(next.refreshToken)).rejects.toMatchObject({ code: 'UNAUTHENTICATED' }); if (kind === 'user') await db.user.update({ where: { id: userId }, data: { isActive: true } }); if (kind === 'membership') await db.membership.update({ where: { userId_establishmentId: { userId, establishmentId: a } }, data: { isActive: true } }); if (kind === 'establishment') await db.establishment.update({ where: { id: a }, data: { isActive: true } }); } });
  it('faz refresh HTTP com cookies reais e exige CSRF', async () => {
    const login = await loginHttp(); const initial = cookies(login);
    const noSession = await request(app).post('/api/auth/refresh').set('Origin', origin).expect(401); expect(noSession.body.error.code).toBe('UNAUTHENTICATED');
    await request(app).post('/api/auth/refresh').set('Origin', origin).set('Cookie', initial.headers).expect(403);
    await request(app).post('/api/auth/refresh').set('Origin', origin).set('Cookie', initial.headers).set('X-CSRF-Token', `${initial.csrf}x`).expect(403);
    now = new Date(now.getTime() + 1000); const rotated = await request(app).post('/api/auth/refresh').set('Origin', origin).set('Cookie', initial.headers).set('X-CSRF-Token', initial.csrf).expect(200); const next = cookies(rotated); expect(next.refresh).not.toBe(initial.refresh); expect(next.csrf).not.toBe(initial.csrf); expect(rotated.body.data.accessToken).toEqual(expect.any(String)); expect(rotated.body.data.accessToken).not.toBe(login.body.data.accessToken);
    const replay = await request(app).post('/api/auth/refresh').set('Origin', origin).set('Cookie', initial.headers).set('X-CSRF-Token', initial.csrf).expect(401); expect(replay.body.error.code).toBe('UNAUTHENTICATED'); expect(cookieHeader(replay)).toMatch(/castro_refresh=;/); expect(cookieHeader(replay)).toMatch(/castro_csrf=;/);
  });
  it('logout revoga sessão sem papéis e não permite revivê-la', async () => {
    const login = await loginHttp(); const creds = cookies(login);
    const access = login.body.data.accessToken as string;
    const sessionId = login.body.data.principal.sessionId as string;
    const membership = await db.membership.findUniqueOrThrow({ where: { userId_establishmentId: { userId, establishmentId: a } } });
    try {
      await db.membershipRoleAssignment.deleteMany({ where: { membershipId: membership.id } });
      for (let i = 0; i < 2; i++) await request(app).post('/api/auth/logout').set('Origin', origin).set('Cookie', creds.headers).set('X-CSRF-Token', creds.csrf).expect(200);
      expect((await db.session.findUniqueOrThrow({ where: { id: sessionId } })).revokedAt).not.toBeNull();
      expect(await db.authEvent.count({ where: { sessionId, event: 'LOGOUT' } })).toBe(1);
    } finally { await db.membershipRoleAssignment.create({ data: { membershipId: membership.id, role: 'OWNER' } }); }
    await request(app).get('/api/auth/me').set('Authorization', `Bearer ${access}`).expect(401);
  });
  it('faz logout HTTP por cookie ou bearer e rejeita ausência de sessão', async () => {
    const login = await loginHttp(); const sessionId = login.body.data.principal.sessionId as string; const creds = cookies(login); const access = login.body.data.accessToken as string;
    await request(app).post('/api/auth/logout').set('Origin', origin).expect(401);
    await request(app).post('/api/auth/logout').set('Origin', origin).set('Cookie', creds.headers).expect(403);
    const logout = await request(app).post('/api/auth/logout').set('Origin', origin).set('Cookie', creds.headers).set('X-CSRF-Token', creds.csrf).expect(200); expect(cookieHeader(logout)).toMatch(/castro_refresh=;/); expect(cookieHeader(logout)).toMatch(/castro_csrf=;/); expect((await db.session.findUniqueOrThrow({ where: { id: sessionId } })).revokedAt).not.toBeNull(); await request(app).get('/api/auth/me').set('Authorization', `Bearer ${access}`).expect(401); await request(app).post('/api/auth/refresh').set('Origin', origin).set('Cookie', creds.headers).set('X-CSRF-Token', creds.csrf).expect(401);
    const other = await loginHttp(); await request(app).post('/api/auth/logout').set('Origin', origin).set('Authorization', `Bearer ${other.body.data.accessToken}`).expect(200); await request(app).get('/api/auth/me').set('Authorization', `Bearer ${other.body.data.accessToken}`).expect(401); await request(app).post('/api/auth/logout').set('Origin', origin).set('Authorization', 'Bearer invalid').expect(401);
  });
  it('rejeita JWT expirado mas permite refresh antes do limite absoluto', async () => {
    const login = await loginHttp(); const creds = cookies(login); now = new Date(now.getTime() + 16 * 60_000); const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.data.accessToken}`).expect(401); expect(me.body.error.code).toBe('TOKEN_EXPIRED'); await request(app).post('/api/auth/refresh').set('Origin', origin).set('Cookie', creds.headers).set('X-CSRF-Token', creds.csrf).expect(200);
  });
  it('nega login HTTP para usuário, vínculo e estabelecimento inativos', async () => {
    for (const kind of ['user', 'membership', 'establishment'] as const) { try { if (kind === 'user') await db.user.update({ where: { id: userId }, data: { isActive: false } }); if (kind === 'membership') await db.membership.update({ where: { userId_establishmentId: { userId, establishmentId: a } }, data: { isActive: false } }); if (kind === 'establishment') await db.establishment.update({ where: { id: a }, data: { isActive: false } }); const response = await request(app).post('/api/auth/login').set('Origin', origin).set('User-Agent', suffix).send({ identifier: username, password, establishmentSlug: slugA }).expect(401); expect(response.body.error.code).toBe('INVALID_CREDENTIALS'); expect(await db.authEvent.count({ where: { event: 'LOGIN_FAILED', userId, userAgent: suffix } })).toBeGreaterThan(0); } finally { if (kind === 'user') await db.user.update({ where: { id: userId }, data: { isActive: true } }); if (kind === 'membership') await db.membership.update({ where: { userId_establishmentId: { userId, establishmentId: a } }, data: { isActive: true } }); if (kind === 'establishment') await db.establishment.update({ where: { id: a }, data: { isActive: true } }); } await loginHttp(); }
  });
  it('restringe papel e tenant no HTTP e na revogação de sessões', async () => {
    const owner = await service.login({ identifier: username, password, establishmentSlug: slugA }); const ownerOther = await service.login({ identifier: username, password, establishmentSlug: slugB }); const waiter = await service.login({ identifier: waiterName, password, establishmentSlug: slugA });
    const protectedApp = express(); protectedApp.get('/tenant/:id', requireAuth(service), requireRoles('OWNER', 'ADMIN'), requireEstablishmentAccess(req => String(req.params.id)), (_req, res) => { res.json({ data: {} }); }); const handleError: ErrorRequestHandler = (error: unknown, _req, res, _next) => { void _next; res.status(error instanceof AuthError && error.code === 'UNAUTHENTICATED' ? 401 : 403).json({ error: { code: error instanceof AuthError ? error.code : 'INTERNAL_ERROR' } }); }; protectedApp.use(handleError);
    await request(protectedApp).get(`/tenant/${a}`).set('Authorization', `Bearer ${owner.accessToken}`).expect(200); const wrongTenant = await request(protectedApp).get(`/tenant/${b}`).set('Authorization', `Bearer ${owner.accessToken}`).set('X-Establishment-Id', a).expect(403); expect(wrongTenant.body.error.code).toBe('FORBIDDEN'); const wrongRole = await request(protectedApp).get(`/tenant/${a}`).set('Authorization', `Bearer ${waiter.accessToken}`).expect(403); expect(wrongRole.body.error.code).toBe('FORBIDDEN');
    await expect(service.revokeSession(waiter.principal, owner.principal.sessionId)).rejects.toMatchObject({ code: 'FORBIDDEN' }); await expect(service.revokeSession(owner.principal, ownerOther.principal.sessionId)).rejects.toMatchObject({ code: 'NOT_FOUND' }); await service.revokeSession(owner.principal, waiter.principal.sessionId); await expect(service.verifyAccessToken(waiter.accessToken)).rejects.toMatchObject({ code: 'UNAUTHENTICATED' }); expect(await db.authEvent.count({ where: { sessionId: waiter.principal.sessionId, event: 'SESSION_REVOKED' } })).toBe(1);
  });
  it('recusa refresh de vínculo sem papel', async () => {
    const pair = await service.login({ identifier: username, password, establishmentSlug: slugA });
    const membership = await db.membership.findUniqueOrThrow({ where: { userId_establishmentId: { userId, establishmentId: a } } });
    try {
      await db.$transaction(tx => replaceMembershipRoles(tx, membership.id, []));
      await expect(service.refresh(pair.refreshToken)).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
      expect(await db.refreshToken.count({ where: { sessionId: pair.principal.sessionId } })).toBe(1);
    } finally { await db.$transaction(tx => replaceMembershipRoles(tx, membership.id, ['OWNER'])); }
  });
  it('permite a ADMIN com papéis acumulados revogar sessão apenas do próprio estabelecimento', async () => {
    const membership = await db.membership.findUniqueOrThrow({ where: { userId_establishmentId: { userId: waiterId, establishmentId: a } } });
    try {
      await db.$transaction(tx => replaceMembershipRoles(tx, membership.id, ['WAITER', 'ADMIN']));
      const actor = await service.login({ identifier: waiterName, password, establishmentSlug: slugA });
      const sameStore = await service.login({ identifier: username, password, establishmentSlug: slugA });
      const otherStore = await service.login({ identifier: username, password, establishmentSlug: slugB });
      await service.revokeSession(actor.principal, sameStore.principal.sessionId);
      await expect(service.verifyAccessToken(sameStore.accessToken)).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
      await expect(service.revokeSession(actor.principal, otherStore.principal.sessionId)).rejects.toMatchObject({ code: 'NOT_FOUND' });
      expect((await service.verifyAccessToken(otherStore.accessToken)).sessionId).toBe(otherStore.principal.sessionId);
    } finally { await db.$transaction(tx => replaceMembershipRoles(tx, membership.id, ['WAITER'])); }
  });
  it('serializa troca de senha concorrente com refresh e login', async () => {
    const pair = await service.login({ identifier: username, password, establishmentSlug: slugA });
    try {
      const [changed, rotated, loggedIn] = await Promise.allSettled([
        service.changePassword(pair.principal, password, nextPassword),
        service.refresh(pair.refreshToken),
        service.login({ identifier: username, password, establishmentSlug: slugA }),
      ]);
      expect(changed.status).toBe('fulfilled');
      for (const result of [rotated, loggedIn]) if (result.status === 'fulfilled') await expect(service.verifyAccessToken(result.value.accessToken)).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
      expect(await db.refreshToken.count({ where: { session: { userId }, revokedAt: null } })).toBe(0);
    } finally { await db.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(password) } }); }
  });
  it('troca senha via HTTP e revoga sessões em todos os estabelecimentos', async () => {
    const login = await loginHttp(); const second = await service.login({ identifier: username, password, establishmentSlug: slugB }); const access = login.body.data.accessToken as string; const sessionId = login.body.data.principal.sessionId as string;
    const change = (currentPassword: string, newPassword: string) => request(app).post('/api/auth/change-password').set('Origin', origin).set('Authorization', `Bearer ${access}`).send({ currentPassword, newPassword });
    await change('wrong-password', nextPassword).expect(401); await change(password, password).expect(422); await change(password, 'password1234').expect(422); const response = await change(password, nextPassword).expect(200); expect(cookieHeader(response)).toMatch(/castro_refresh=;/); expect(cookieHeader(response)).toMatch(/castro_csrf=;/); await request(app).get('/api/auth/me').set('Authorization', `Bearer ${access}`).expect(401); await expect(service.verifyAccessToken(second.accessToken)).rejects.toMatchObject({ code: 'UNAUTHENTICATED' }); expect(await db.authEvent.count({ where: { userId, sessionId, event: 'PASSWORD_CHANGED' } })).toBe(1); expect(await db.authEvent.count({ where: { sessionId: second.principal.sessionId, event: 'SESSION_REVOKED' } })).toBe(1); await db.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(password) } });
  });
  it('bloqueia revogação entre tenants e invalida sessões na troca de senha', async () => { const first = await service.login({ identifier: username, password, establishmentSlug: slugA }); const second = await service.login({ identifier: username, password, establishmentSlug: slugB }); await expect(service.revokeSession(first.principal, second.principal.sessionId)).rejects.toMatchObject({ code: 'NOT_FOUND' }); await expect(service.changePassword(first.principal, 'wrong', nextPassword)).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' }); await service.changePassword(first.principal, password, nextPassword); await expect(service.verifyAccessToken(second.accessToken)).rejects.toMatchObject({ code: 'UNAUTHENTICATED' }); expect((await service.login({ identifier: email, password: nextPassword, establishmentSlug: slugA })).principal.user.id).toBe(userId); });
  it('impede enumeração e limita falhas repetidas', async () => { const validName = await request(app).post('/api/auth/login').set('User-Agent', suffix).send({ identifier: username, password: 'wrong' }); const unknown = await request(app).post('/api/auth/login').set('User-Agent', suffix).send({ identifier: `unknown-${suffix}`, password: 'wrong' }); expect(validName.status).toBe(401); expect(unknown.body).toEqual(validName.body); for (let i = 0; i < 4; i++) await request(app).post('/api/auth/login').set('User-Agent', suffix).send({ identifier: username, password: 'wrong' }); const blocked = await request(app).post('/api/auth/login').set('User-Agent', suffix).send({ identifier: username, password: 'wrong' }); expect(blocked.status).toBe(429); expect(blocked.body.error.code).toBe('RATE_LIMITED'); const events = await db.authEvent.findMany({ where: { userAgent: suffix } }); expect(events.length).toBeGreaterThanOrEqual(5); expect(JSON.stringify(events)).not.toContain('wrong'); });
  it('impede acesso depois da expiração absoluta', async () => { const pair = await service.login({ identifier: username, password: nextPassword, establishmentSlug: slugA }); now = new Date(now.getTime() + 31 * 24 * 60 * 60_000); await expect(service.refresh(pair.refreshToken)).rejects.toMatchObject({ code: 'UNAUTHENTICATED' }); await expect(service.verifyAccessToken(pair.accessToken)).rejects.toMatchObject({ code: 'TOKEN_EXPIRED' }); });
});
