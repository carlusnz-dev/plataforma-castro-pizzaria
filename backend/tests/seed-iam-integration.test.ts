import { randomUUID } from 'node:crypto';
import { PrismaClient, type Prisma } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seedIam, type SeedIamEnvironment } from '../prisma/seeds/iam.js';

const url = process.env.DATABASE_URL;
function assertTestDatabase(value: string): string {
  const parsed = new URL(value);
  const name = decodeURIComponent(parsed.pathname.slice(1));
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol) || !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) || !/test$/i.test(name) || name.includes('/') || parsed.search || parsed.hash) throw new Error('A integração exige PostgreSQL local em banco cujo nome termina em test.');
  return value;
}
if (url) assertTestDatabase(url);
const syntheticUsernames = ['seed.waiter.1', 'seed.cashier.1', 'seed.combined.1', 'seed.waiter.2', 'seed.cashier.2'];

describe.skipIf(!url)('seed de identidade em PostgreSQL', () => {
  let db: PrismaClient;
  beforeAll(() => { db = new PrismaClient({ adapter: new PrismaPg({ connectionString: assertTestDatabase(url!) }) }); });
  afterAll(async () => { if (db) await db.$disconnect(); });

  // Libera os nomes fixos apenas dentro da transação; o rollback restaura um seed já existente.
  async function releaseSyntheticNames(tx: Prisma.TransactionClient, suffix: string): Promise<void> {
    const emails = syntheticUsernames.map(username => `${username}@example.invalid`);
    const users = await tx.user.findMany({ where: { OR: [{ username: { in: syntheticUsernames } }, { email: { in: emails } }] }, select: { id: true } });
    for (const [index, user] of users.entries()) {
      const moved = `moved-${index}-${suffix}`;
      await tx.user.update({ where: { id: user.id }, data: { username: moved, email: `${moved}@example.invalid` } });
    }
  }

  it('repete o seed e recusa conta sintética vinculada a outro estabelecimento', async () => {
    const suffix = randomUUID().replaceAll('-', '');
    const env: SeedIamEnvironment = {
      SEED_ESTABLISHMENT_NAME: 'Loja do seed', SEED_ESTABLISHMENT_SLUG: `seed-${suffix}`,
      SEED_ADMIN_NAME: 'Administrador sintético', SEED_ADMIN_USERNAME: `admin-${suffix}`, SEED_ADMIN_EMAIL: `admin-${suffix}@example.invalid`, SEED_ADMIN_ROLE: 'ADMIN',
    };
    const rollback = new Error('Rollback intencional do teste.');

    await db.$transaction(async tx => {
      await releaseSyntheticNames(tx, suffix);
      const first = await seedIam(tx, env, randomUUID());
      const repeatedHash = randomUUID();
      const repeated = await seedIam(tx, env, repeatedHash);
      const ids = (context: typeof first) => context.establishments.flatMap(store => store.users.map(user => [user.id, user.membershipId]));
      expect(ids(repeated)).toEqual(ids(first));

      const account = await tx.user.findUniqueOrThrow({ where: { username: 'seed.waiter.1' } });
      expect(account.passwordHash).toBe(repeatedHash);
      const other = await tx.establishment.create({ data: { name: 'Outra loja', slug: `other-${suffix}` } });
      await tx.membership.create({ data: { userId: account.id, establishmentId: other.id, roles: { create: { role: 'WAITER' } } } });
      await tx.membership.updateMany({ where: { userId: account.id }, data: { isActive: false } });
      await tx.user.update({ where: { id: account.id }, data: { isActive: false } });
      const snapshot = () => tx.user.findUniqueOrThrow({ where: { id: account.id }, include: { memberships: { orderBy: { id: 'asc' }, include: { roles: { orderBy: { id: 'asc' } } } } } });
      const before = await snapshot();

      await expect(seedIam(tx, env, randomUUID())).rejects.toThrow('Conta sintética vinculada a outro estabelecimento.');
      expect(await snapshot()).toEqual(before);
      throw rollback;
    }, { timeout: 30000, maxWait: 30000 }).catch((error: unknown) => { if (error !== rollback) throw error; });
  }, 60000);

  it('recusa administradores vinculados a outro estabelecimento sem alterar as contas', async () => {
    const suffix = randomUUID().replaceAll('-', '');
    const env: SeedIamEnvironment = {
      SEED_ESTABLISHMENT_NAME: 'Loja do seed', SEED_ESTABLISHMENT_SLUG: `seed-${suffix}`,
      SEED_ADMIN_NAME: 'Administrador sintético', SEED_ADMIN_USERNAME: `admin-${suffix}`, SEED_ADMIN_EMAIL: `admin-${suffix}@example.invalid`, SEED_ADMIN_ROLE: 'ADMIN',
    };
    const rollback = new Error('Rollback intencional do teste.');

    await db.$transaction(async tx => {
      await releaseSyntheticNames(tx, suffix);
      await seedIam(tx, env, randomUUID());
      const other = await tx.establishment.create({ data: { name: 'Outra loja', slug: `other-${suffix}` } });

      // O segundo administrador vem primeiro: assim cada recusa só pode partir da conta em teste.
      for (const username of ['admin.demo2', env.SEED_ADMIN_USERNAME]) {
        const account = await tx.user.findUniqueOrThrow({ where: { username } });
        await tx.membership.create({ data: { userId: account.id, establishmentId: other.id, roles: { create: { role: 'WAITER' } } } });
        await tx.membership.updateMany({ where: { userId: account.id }, data: { isActive: false } });
        await tx.user.update({ where: { id: account.id }, data: { isActive: false } });
        const snapshot = () => tx.user.findUniqueOrThrow({ where: { id: account.id }, include: { memberships: { orderBy: { id: 'asc' }, include: { roles: { orderBy: { id: 'asc' } } } } } });
        const before = await snapshot();

        await expect(seedIam(tx, env, randomUUID())).rejects.toThrow('Conta de administrador vinculada a outro estabelecimento.');
        expect(await snapshot()).toEqual(before);
      }
      throw rollback;
    }, { timeout: 30000, maxWait: 30000 }).catch((error: unknown) => { if (error !== rollback) throw error; });
  }, 60000);
});
