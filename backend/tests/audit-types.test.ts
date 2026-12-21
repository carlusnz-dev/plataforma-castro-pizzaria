import type { Prisma, PrismaClient } from '@prisma/client';
import { expect, it } from 'vitest';
import type { OperationalAuditInput } from '../src/dominio/operational/audit.js';
import { writeOperationalAudit } from '../src/infrastructure/audit/operational.js';

// Este trecho é verificado pelo typecheck; nunca executa consultas.
function checkTransactionType(prisma: PrismaClient, tx: Prisma.TransactionClient, event: OperationalAuditInput): void {
  // @ts-expect-error O cliente raiz não é uma transação interativa.
  void writeOperationalAudit(prisma, event);
  void writeOperationalAudit(tx, event);
}
it('exige transação na assinatura do gravador', () => { expect(checkTransactionType).toBeTypeOf('function'); });
