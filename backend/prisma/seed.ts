import { MembershipRole } from '@prisma/client';
import argon2 from 'argon2';
import { z } from 'zod';
import { assertLocalDatabaseUrl, createPrismaClient } from '../src/infrastructure/database/prisma.js';

const normalized = z.string().trim().toLowerCase();
const secondEstablishment = {
  name: 'Estabelecimento Demo 2',
  slug: 'estabelecimento-demo-2',
  adminName: 'Admin Demo 2',
  adminUsername: 'admin.demo2',
  adminEmail: 'admin.demo2@example.invalid',
} as const;
const environment = z.object({
  DATABASE_URL: z.string().min(1),
  SEED_ESTABLISHMENT_NAME: z.string().trim().min(1),
  SEED_ESTABLISHMENT_SLUG: normalized.max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  SEED_ADMIN_NAME: z.string().trim().min(1),
  SEED_ADMIN_USERNAME: normalized.regex(/^[a-z0-9][a-z0-9._-]{1,63}$/),
  SEED_ADMIN_EMAIL: normalized.max(254).email(),
  SEED_ADMIN_PASSWORD: z.string().min(12).max(128),
  SEED_ADMIN_ROLE: z.nativeEnum(MembershipRole).default('ADMIN'),
});

async function main(): Promise<void> {
  const parsed = environment.safeParse(process.env);
  if (!parsed.success) throw new Error('Variáveis de ambiente do seed inválidas ou ausentes.');
  const env = parsed.data;
  const prisma = createPrismaClient(assertLocalDatabaseUrl(env.DATABASE_URL));
  try {
    const passwordHash = await argon2.hash(env.SEED_ADMIN_PASSWORD, {
      type: argon2.argon2id,
      memoryCost: 19 * 1024,
      timeCost: 2,
      parallelism: 1,
    });
    await prisma.$transaction(async (tx) => {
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
      const user = await tx.user.upsert({
        where: { username: env.SEED_ADMIN_USERNAME },
        create: { username: env.SEED_ADMIN_USERNAME, email: env.SEED_ADMIN_EMAIL, name: env.SEED_ADMIN_NAME, passwordHash },
        update: { name: env.SEED_ADMIN_NAME, passwordHash, isActive: true },
      });
      await tx.membership.upsert({
        where: { userId_establishmentId: { userId: user.id, establishmentId: establishment.id } },
        create: { userId: user.id, establishmentId: establishment.id, role: env.SEED_ADMIN_ROLE },
        update: { role: env.SEED_ADMIN_ROLE, isActive: true },
      });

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
      await tx.membership.upsert({
        where: { userId_establishmentId: { userId: demoUser.id, establishmentId: demoEstablishment.id } },
        create: { userId: demoUser.id, establishmentId: demoEstablishment.id, role: 'ADMIN' },
        update: { role: 'ADMIN', isActive: true },
      });
    });
    console.log('Seed de desenvolvimento concluído.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(() => {
  console.error('Falha ao executar o seed de desenvolvimento. Verifique a configuração e a consistência dos dados.');
  process.exitCode = 1;
});
