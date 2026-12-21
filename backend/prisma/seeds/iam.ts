import type { MembershipRole, Prisma } from '@prisma/client';
import type { SeedContext } from './types.js';

export interface SeedIamEnvironment {
  SEED_ESTABLISHMENT_NAME: string; SEED_ESTABLISHMENT_SLUG: string;
  SEED_ADMIN_NAME: string; SEED_ADMIN_USERNAME: string; SEED_ADMIN_EMAIL: string; SEED_ADMIN_ROLE: MembershipRole;
}

const secondEstablishment = {
  name: 'Estabelecimento Demo 2',
  slug: 'estabelecimento-demo-2',
  adminName: 'Admin Demo 2',
  adminUsername: 'admin.demo2',
  adminEmail: 'admin.demo2@example.invalid',
} as const;
export async function replaceMembershipRoles(tx: Prisma.TransactionClient, membershipId: string, roles: MembershipRole[]): Promise<void> {
  await tx.membershipRoleAssignment.deleteMany({ where: { membershipId, role: { notIn: roles } } });
  for (const role of roles) await tx.membershipRoleAssignment.upsert({ where: { membershipId_role: { membershipId, role } }, create: { membershipId, role }, update: {} });
}

// A senha é global: a conta só pode ser reutilizada se não tiver vínculo com outro estabelecimento.
async function assertNoForeignMembership(tx: Prisma.TransactionClient, userId: string | undefined, establishmentId: string, accountLabel: string): Promise<void> {
  if (userId && await tx.membership.count({ where: { userId, establishmentId: { not: establishmentId } } }) > 0) {
    throw new Error(`${accountLabel} vinculada a outro estabelecimento. O seed não altera essa conta.`);
  }
}

export async function seedIam(tx: Prisma.TransactionClient, env: SeedIamEnvironment, passwordHash: string): Promise<SeedContext> {
  if (
    env.SEED_ESTABLISHMENT_SLUG === secondEstablishment.slug ||
    env.SEED_ADMIN_USERNAME === secondEstablishment.adminUsername ||
    env.SEED_ADMIN_EMAIL === secondEstablishment.adminEmail
  ) {
    throw new Error('Os dados do primeiro seed colidem com os dados fixos do segundo estabelecimento.');
  }

  const establishment = await tx.establishment.upsert({
    where: { slug: env.SEED_ESTABLISHMENT_SLUG },
    create: { slug: env.SEED_ESTABLISHMENT_SLUG, name: env.SEED_ESTABLISHMENT_NAME },
    update: { name: env.SEED_ESTABLISHMENT_NAME, isActive: true },
  });
  const existing = await tx.user.findUnique({ where: { username: env.SEED_ADMIN_USERNAME } });
  const emailOwner = await tx.user.findUnique({ where: { email: env.SEED_ADMIN_EMAIL } });
  if ((existing && existing.email !== env.SEED_ADMIN_EMAIL) || (emailOwner && emailOwner.id !== existing?.id)) {
    throw new Error('Usuário e e-mail do seed não identificam a mesma conta.');
  }
  await assertNoForeignMembership(tx, existing?.id, establishment.id, 'Conta de administrador');
  const user = await tx.user.upsert({
    where: { username: env.SEED_ADMIN_USERNAME },
    create: { username: env.SEED_ADMIN_USERNAME, email: env.SEED_ADMIN_EMAIL, name: env.SEED_ADMIN_NAME, passwordHash },
    update: { name: env.SEED_ADMIN_NAME, passwordHash, isActive: true },
  });
  const adminMembership = await tx.membership.upsert({
    where: { userId_establishmentId: { userId: user.id, establishmentId: establishment.id } },
    create: { userId: user.id, establishmentId: establishment.id },
    update: { isActive: true },
  });
  await replaceMembershipRoles(tx, adminMembership.id, [env.SEED_ADMIN_ROLE]);

  const demoEstablishment = await tx.establishment.upsert({
    where: { slug: secondEstablishment.slug },
    create: { slug: secondEstablishment.slug, name: secondEstablishment.name },
    update: { name: secondEstablishment.name, isActive: true },
  });
  const demoExisting = await tx.user.findUnique({ where: { username: secondEstablishment.adminUsername } });
  const demoEmailOwner = await tx.user.findUnique({ where: { email: secondEstablishment.adminEmail } });
  if ((demoExisting && demoExisting.email !== secondEstablishment.adminEmail) || (demoEmailOwner && demoEmailOwner.id !== demoExisting?.id)) {
    throw new Error('Usuário e e-mail do seed não identificam a mesma conta.');
  }
  await assertNoForeignMembership(tx, demoExisting?.id, demoEstablishment.id, 'Conta de administrador');
  const demoUser = await tx.user.upsert({
    where: { username: secondEstablishment.adminUsername },
    create: {
      username: secondEstablishment.adminUsername,
      email: secondEstablishment.adminEmail,
      name: secondEstablishment.adminName,
      passwordHash,
    },
    update: { name: secondEstablishment.adminName, passwordHash, isActive: true },
  });
  const demoMembership = await tx.membership.upsert({
    where: { userId_establishmentId: { userId: demoUser.id, establishmentId: demoEstablishment.id } },
    create: { userId: demoUser.id, establishmentId: demoEstablishment.id },
    update: { isActive: true },
  });
  await replaceMembershipRoles(tx, demoMembership.id, ['ADMIN']);
  const seeded: SeedContext['establishments'] = [
    { establishment, users: [{ id: user.id, username: user.username, membershipId: adminMembership.id, roles: [env.SEED_ADMIN_ROLE] }] },
    { establishment: demoEstablishment, users: [{ id: demoUser.id, username: demoUser.username, membershipId: demoMembership.id, roles: ['ADMIN'] }] },
  ];
  for (const [index, store] of [establishment, demoEstablishment].entries()) {
    for (const [kind, roles] of [['waiter', ['WAITER']], ['cashier', ['CASHIER']], ...(index === 0 ? [['combined', ['WAITER', 'CASHIER']]] : [])] as [string, MembershipRole[]][]) {
      const username = `seed.${kind}.${index + 1}`;
      const email = `${username}@example.invalid`;
      if (username === env.SEED_ADMIN_USERNAME || email === env.SEED_ADMIN_EMAIL) throw new Error('Dados do administrador colidem com usuário sintético.');
      const existingUser = await tx.user.findUnique({ where: { username } });
      const owner = await tx.user.findUnique({ where: { email } });
      if ((existingUser && existingUser.email !== email) || (owner && owner.id !== existingUser?.id)) throw new Error('Conflito de usuário sintético.');
      await assertNoForeignMembership(tx, existingUser?.id, store.id, 'Conta sintética');
      const synthetic = await tx.user.upsert({ where: { username }, create: { username, email, name: `Demo ${kind} ${index + 1}`, passwordHash }, update: { passwordHash, isActive: true } });
      const membership = await tx.membership.upsert({ where: { userId_establishmentId: { userId: synthetic.id, establishmentId: store.id } }, create: { userId: synthetic.id, establishmentId: store.id }, update: { isActive: true } });
      await replaceMembershipRoles(tx, membership.id, roles);
      seeded[index]!.users.push({ id: synthetic.id, username: synthetic.username, membershipId: membership.id, roles });
    }
  }
  return { tx, establishments: seeded };
}
