import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

export function assertLocalDatabaseUrl(connectionString: string | undefined): string {
  if (!connectionString) throw new Error('DATABASE_URL é obrigatória.');

  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error('DATABASE_URL deve apontar para um banco PostgreSQL local.');
  }

  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['127.0.0.1', '[::1]', 'localhost'].includes(url.hostname) ||
    !/^\/[^/]+$/.test(url.pathname) ||
    /%2f/i.test(url.pathname) ||
    url.search ||
    url.hash
  ) {
    throw new Error('DATABASE_URL deve apontar para um banco PostgreSQL local sem parâmetros.');
  }
  return connectionString;
}

export function createPrismaClient(databaseUrl: string): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
}
