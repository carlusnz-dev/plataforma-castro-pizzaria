import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { writeOperationalAudit } from '../src/infrastructure/audit/operational.js';

const url = process.env.DATABASE_URL;
function assertTestDatabase(value: string): string {
  const parsed = new URL(value);
  const name = decodeURIComponent(parsed.pathname.slice(1));
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol) || !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) || !/test$/i.test(name) || name.includes('/') || parsed.search || parsed.hash) throw new Error('A integração exige PostgreSQL local em banco cujo nome termina em test.');
  return value;
}
if (url) assertTestDatabase(url);
describe.skipIf(!url)('auditoria operacional PostgreSQL', () => {
  const suffix = randomUUID().replaceAll('-', '');
  const a = randomUUID(); const b = randomUUID(); const userId = randomUUID();
  let db: PrismaClient;
  const event = { establishmentId: a, actorUserId: userId, action: 'TABLE_CREATED', targetType: 'TABLE', targetId: randomUUID(), changes: { label: 'A' } } as const;
  beforeAll(async () => {
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString: assertTestDatabase(url!) }) });
    await db.establishment.createMany({ data: [{ id: a, name: 'A', slug: `audit-a-${suffix}` }, { id: b, name: 'B', slug: `audit-b-${suffix}` }] });
    await db.user.create({ data: { id: userId, name: 'Ator sintético', username: `audit-${suffix}`, email: `audit-${suffix}@example.invalid`, passwordHash: randomUUID() } });
    await db.membership.create({ data: { userId, establishmentId: a } });
  });
  afterAll(async () => {
    if (!db) return;
    await db.operationalAuditEvent.deleteMany({ where: { establishmentId: { in: [a, b] } } });
    await db.membership.deleteMany({ where: { userId } });
    await db.user.deleteMany({ where: { id: userId } });
    await db.establishment.deleteMany({ where: { id: { in: [a, b] } } });
    await db.$disconnect();
  });
  it('grava a mudança e a auditoria na mesma transação', async () => {
    await db.$transaction(async tx => { await tx.establishment.update({ where: { id: a }, data: { name: 'Alterado' } }); await writeOperationalAudit(tx, event); });
    expect((await db.establishment.findUniqueOrThrow({ where: { id: a } })).name).toBe('Alterado');
    expect(await db.operationalAuditEvent.count({ where: { targetId: event.targetId } })).toBe(1);
  });
  it('desfaz a mudança quando a auditoria falha', async () => {
    const before = await db.establishment.findUniqueOrThrow({ where: { id: a } });
    await expect(db.$transaction(async tx => { await tx.establishment.update({ where: { id: a }, data: { name: 'Rollback' } }); await writeOperationalAudit(tx, { ...event, actorUserId: randomUUID(), targetId: randomUUID() }); })).rejects.toThrow();
    expect((await db.establishment.findUniqueOrThrow({ where: { id: a } })).name).toBe(before.name);
  });
  it('desfaz a auditoria quando a mudança falha', async () => {
    const targetId = randomUUID();
    await expect(db.$transaction(async tx => { await writeOperationalAudit(tx, { ...event, targetId }); await tx.establishment.update({ where: { id: randomUUID() }, data: { name: 'Inexistente' } }); })).rejects.toThrow();
    expect(await db.operationalAuditEvent.count({ where: { targetId } })).toBe(0);
  });
  it('recusa ator de outro estabelecimento', async () => {
    await expect(db.$transaction(tx => writeOperationalAudit(tx, { ...event, establishmentId: b, targetId: randomUUID() }))).rejects.toThrow();
  });
  it('ignora campos excedentes, inclusive horário fornecido por variável', async () => {
    const targetId = randomUUID();
    const withExtra = { ...event, targetId, createdAt: new Date('2000-01-01T00:00:00.000Z') };
    await db.$transaction(tx => writeOperationalAudit(tx, withExtra));
    const saved = await db.operationalAuditEvent.findFirstOrThrow({ where: { targetId } });
    expect(saved.createdAt.getTime()).toBeGreaterThan(withExtra.createdAt.getTime());
  });
  it('usa horário gerado no banco, não o relógio da aplicação', async () => {
    const targetId = randomUUID();
    await db.$transaction(async tx => {
      const [row] = await tx.$queryRaw<{ now: Date }[]>`SELECT CURRENT_TIMESTAMP::timestamptz(3) AS now`;
      await tx.$queryRaw`SELECT 1 AS value FROM pg_sleep(0.15)`;
      await writeOperationalAudit(tx, { ...event, targetId });
      const saved = await tx.operationalAuditEvent.findFirstOrThrow({ where: { targetId } });
      expect(saved.createdAt.toISOString()).toBe(row!.now.toISOString());
    });
  });
});
