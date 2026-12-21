import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Client } from 'pg';
import { describe, expect, it } from 'vitest';

const url = process.env.DATABASE_URL;
function assertTestDatabase(value: string): string {
  const parsed = new URL(value);
  const name = decodeURIComponent(parsed.pathname.slice(1));
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol) || !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) || !/test$/i.test(name) || name.includes('/') || parsed.search || parsed.hash) throw new Error('A integração exige PostgreSQL local em banco cujo nome termina em test.');
  return value;
}
if (url) assertTestDatabase(url);
const initialPath = new URL('../prisma/migrations/202612180001_init_auth_schema/migration.sql', import.meta.url);
const upgradePath = new URL('../prisma/migrations/202612210001_membership_roles/migration.sql', import.meta.url);
const roles = ['OWNER', 'ADMIN', 'WAITER', 'CASHIER', 'KITCHEN'] as const;

type Fixture = { id: string; role: string; active: boolean };
async function withTemporaryDatabase(run: (db: Client, fixtures: Fixture[], connectionString: string) => Promise<void>): Promise<void> {
  const base = assertTestDatabase(url!);
  const name = `castro_${randomUUID().replaceAll('-', '')}_test`;
  const admin = new Client({ connectionString: base });
  await admin.connect();
  let created = false;
  let db: Client | undefined;
  try {
    // Nome construído exclusivamente com prefixo fixo e UUID hexadecimal.
    await admin.query(`CREATE DATABASE "${name}"`);
    created = true;
    const temporaryUrl = new URL(base); temporaryUrl.pathname = `/${name}`;
    const connectionString = assertTestDatabase(temporaryUrl.toString());
    db = new Client({ connectionString });
    await db.connect();
    await db.query(await readFile(initialPath, 'utf8'));
    const userId = randomUUID();
    await db.query('INSERT INTO "User" (id, name, username, email, "passwordHash", "updatedAt") VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)', [userId, 'Usuário', `user-${randomUUID()}`, `${randomUUID()}@example.invalid`, randomUUID()]);
    const fixtures: Fixture[] = [];
    for (const role of roles) for (const active of [true, false]) {
      const establishmentId = randomUUID(); const membershipId = randomUUID();
      await db.query('INSERT INTO "Establishment" (id, name, slug, "updatedAt") VALUES ($1, $2, $3, CURRENT_TIMESTAMP)', [establishmentId, 'Loja', `loja-${randomUUID()}`]);
      await db.query('INSERT INTO "Membership" (id, "userId", "establishmentId", role, "isActive") VALUES ($1, $2, $3, $4, $5)', [membershipId, userId, establishmentId, role, active]);
      fixtures.push({ id: membershipId, role, active });
    }
    await run(db, fixtures, connectionString);
  } finally {
    try { if (db) await db.end(); }
    finally { try { if (created) await admin.query(`DROP DATABASE "${name}" WITH (FORCE)`); } finally { await admin.end(); } }
  }
}

describe.skipIf(!url)('upgrade de papéis em PostgreSQL', () => {
  it('preserva cada papel e a situação dos vínculos e remove a coluna anterior', async () => {
    await withTemporaryDatabase(async (db, fixtures) => {
      await db.query(await readFile(upgradePath, 'utf8'));
      const result = await db.query<{ id: string; role: string; active: boolean }>('SELECT m.id, r.role, m."isActive" AS active FROM "Membership" m JOIN "MembershipRoleAssignment" r ON r."membershipId" = m.id ORDER BY m.id');
      expect(result.rows).toEqual([...fixtures].sort((a, b) => a.id.localeCompare(b.id)));
      const column = await db.query('SELECT 1 FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 AND column_name = $3', ['public', 'Membership', 'role']);
      expect(column.rowCount).toBe(0);
    });
  });
  it('reverte toda a migration se a remoção da coluna falhar e permite nova tentativa', async () => {
    await withTemporaryDatabase(async (db, fixtures) => {
      await db.query('CREATE VIEW "role_dependency" AS SELECT role FROM "Membership"');
      const migration = await readFile(upgradePath, 'utf8');
      await expect(db.query(migration)).rejects.toThrow();
      await db.query('ROLLBACK');
      const table = await db.query<{ name: string | null }>('SELECT to_regclass($1) AS name', ['"MembershipRoleAssignment"']);
      expect(table.rows[0]!.name).toBeNull();
      const rows = await db.query<{ id: string; role: string; active: boolean }>('SELECT id, role, "isActive" AS active FROM "Membership" ORDER BY id');
      expect(rows.rows).toEqual([...fixtures].sort((a, b) => a.id.localeCompare(b.id)));
      await db.query('DROP VIEW "role_dependency"');
      await db.query(migration);
      const count = await db.query<{ count: string }>('SELECT count(*) AS count FROM "MembershipRoleAssignment"');
      expect(Number(count.rows[0]!.count)).toBe(fixtures.length);
    });
  });
  it('bloqueia alterações concorrentes antes de copiar os papéis', async () => {
    await withTemporaryDatabase(async (db, fixtures, connectionString) => {
      const migration = await readFile(upgradePath, 'utf8');
      // Para no LOCK TABLE: o ADD CONSTRAINT posterior também bloqueia escrita e mascararia a ausência do lock.
      const lockStart = migration.indexOf('LOCK TABLE "Membership"');
      expect(lockStart).toBeGreaterThanOrEqual(0);
      const throughLock = migration.slice(0, migration.indexOf(';', lockStart) + 1);
      const other = new Client({ connectionString });
      await other.connect();
      try {
        await db.query(throughLock);
        await other.query('SET statement_timeout = 200');
        // 57014 (query_canceled): o UPDATE ficou bloqueado até estourar o statement_timeout.
        await expect(other.query('UPDATE "Membership" SET role = $1 WHERE id = $2', ['ADMIN', fixtures[0]!.id])).rejects.toMatchObject({ code: '57014' });
      } finally { await db.query('ROLLBACK'); await other.end(); }
    });
  });
});
