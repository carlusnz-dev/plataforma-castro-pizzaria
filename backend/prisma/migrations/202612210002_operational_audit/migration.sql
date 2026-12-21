BEGIN;
CREATE TYPE "OperationalAuditAction" AS ENUM ('MENU_PUBLISHED', 'MENU_UNPUBLISHED', 'MENU_ITEM_CREATED', 'MENU_ITEM_UPDATED', 'TABLE_CREATED', 'TABLE_UPDATED', 'TAB_OPENED', 'TAB_CLOSED');
CREATE TYPE "OperationalAuditTarget" AS ENUM ('MENU', 'MENU_ITEM', 'TABLE', 'TAB');
CREATE TABLE "OperationalAuditEvent" (
  "id" UUID NOT NULL,
  "establishmentId" UUID NOT NULL,
  "actorUserId" UUID NOT NULL,
  "action" "OperationalAuditAction" NOT NULL,
  "targetType" "OperationalAuditTarget" NOT NULL,
  "targetId" UUID NOT NULL,
  "changes" JSONB NOT NULL,
  "reason" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT transaction_timestamp(),
  CONSTRAINT "OperationalAuditEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "OperationalAuditEvent_actorUserId_establishmentId_fkey" FOREIGN KEY ("actorUserId", "establishmentId") REFERENCES "Membership"("userId", "establishmentId") ON DELETE RESTRICT ON UPDATE NO ACTION
);
CREATE INDEX "OperationalAuditEvent_establishmentId_createdAt_idx" ON "OperationalAuditEvent"("establishmentId", "createdAt");
CREATE INDEX "OperationalAuditEvent_establishmentId_targetType_targetId_idx" ON "OperationalAuditEvent"("establishmentId", "targetType", "targetId");
COMMIT;
