import type { Prisma } from '@prisma/client';
import type { OperationalAuditInput } from '../../dominio/operational/audit.js';
export type AuditTransaction = Prisma.TransactionClient & { $connect?: never };
export type OperationalAuditWriter = (tx: AuditTransaction, event: OperationalAuditInput) => Promise<void>;
export const writeOperationalAudit: OperationalAuditWriter = async (tx, event) => {
  const { establishmentId, actorUserId, action, targetType, targetId, changes, reason } = event;
  await tx.operationalAuditEvent.create({ data: { establishmentId, actorUserId, action, targetType, targetId, changes, reason } });
};
