import type { MembershipRole, Prisma } from '@prisma/client';
export interface SeedContext {
  tx: Prisma.TransactionClient;
  establishments: { establishment: { id: string; name: string; slug: string }; users: { id: string; username: string; membershipId: string; roles: MembershipRole[] }[] }[];
}
