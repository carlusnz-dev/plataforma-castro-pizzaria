BEGIN;
LOCK TABLE "Membership" IN SHARE ROW EXCLUSIVE MODE;
CREATE TABLE "MembershipRoleAssignment" (
  "id" UUID NOT NULL,
  "membershipId" UUID NOT NULL,
  "role" "MembershipRole" NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MembershipRoleAssignment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MembershipRoleAssignment_membershipId_role_key" ON "MembershipRoleAssignment"("membershipId", "role");
ALTER TABLE "MembershipRoleAssignment" ADD CONSTRAINT "MembershipRoleAssignment_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "Membership"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;
INSERT INTO "MembershipRoleAssignment" ("id", "membershipId", "role") SELECT gen_random_uuid(), "id", "role" FROM "Membership";
ALTER TABLE "Membership" DROP COLUMN "role";
COMMIT;
