CREATE TYPE "MembershipRole" AS ENUM ('OWNER', 'ADMIN', 'WAITER', 'CASHIER', 'KITCHEN');
CREATE TYPE "AuthEventType" AS ENUM ('LOGIN_SUCCESS', 'LOGIN_FAILED', 'TOKEN_REFRESH', 'TOKEN_REUSE_DETECTED', 'LOGOUT', 'PASSWORD_CHANGED', 'SESSION_REVOKED');

CREATE TABLE "User" (
  "id" UUID NOT NULL, "name" TEXT NOT NULL, "username" TEXT NOT NULL, "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL, "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "User_username_normalized_check" CHECK ("username" ~ '^[a-z0-9][a-z0-9._-]{1,63}$'),
  CONSTRAINT "User_email_normalized_check" CHECK ("email" = lower(btrim("email")) AND char_length("email") <= 254)
);
CREATE TABLE "Establishment" (
  "id" UUID NOT NULL, "name" TEXT NOT NULL, "slug" TEXT NOT NULL, "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "Establishment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Establishment_slug_normalized_check" CHECK ("slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length("slug") <= 100)
);
CREATE TABLE "Membership" (
  "id" UUID NOT NULL, "userId" UUID NOT NULL, "establishmentId" UUID NOT NULL, "role" "MembershipRole" NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Membership_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Session" (
  "id" UUID NOT NULL, "userId" UUID NOT NULL, "establishmentId" UUID NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "lastActivityAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMPTZ(3) NOT NULL, "revokedAt" TIMESTAMPTZ(3),
  CONSTRAINT "Session_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Session_expiration_check" CHECK ("expiresAt" > "createdAt")
);
CREATE TABLE "RefreshToken" (
  "id" UUID NOT NULL, "sessionId" UUID NOT NULL, "tokenHash" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  "usedAt" TIMESTAMPTZ(3), "revokedAt" TIMESTAMPTZ(3),
  CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "RefreshToken_expiration_check" CHECK ("expiresAt" > "createdAt")
);
CREATE TABLE "AuthEvent" (
  "id" UUID NOT NULL, "userId" UUID, "sessionId" UUID, "event" "AuthEventType" NOT NULL,
  "ipAddress" VARCHAR(64), "userAgent" VARCHAR(255), "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuthEvent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "Establishment_slug_key" ON "Establishment"("slug");
CREATE UNIQUE INDEX "Membership_userId_establishmentId_key" ON "Membership"("userId", "establishmentId");
CREATE INDEX "Membership_establishmentId_idx" ON "Membership"("establishmentId");
CREATE INDEX "Session_userId_establishmentId_idx" ON "Session"("userId", "establishmentId");
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");
CREATE UNIQUE INDEX "RefreshToken_tokenHash_key" ON "RefreshToken"("tokenHash");
CREATE INDEX "RefreshToken_sessionId_idx" ON "RefreshToken"("sessionId");
CREATE INDEX "RefreshToken_expiresAt_idx" ON "RefreshToken"("expiresAt");
CREATE UNIQUE INDEX "RefreshToken_one_active_per_session" ON "RefreshToken"("sessionId") WHERE "usedAt" IS NULL AND "revokedAt" IS NULL;
CREATE INDEX "AuthEvent_userId_createdAt_idx" ON "AuthEvent"("userId", "createdAt");
CREATE INDEX "AuthEvent_sessionId_createdAt_idx" ON "AuthEvent"("sessionId", "createdAt");
CREATE INDEX "AuthEvent_createdAt_idx" ON "AuthEvent"("createdAt");

ALTER TABLE "Membership" ADD CONSTRAINT "Membership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_establishmentId_fkey" FOREIGN KEY ("establishmentId") REFERENCES "Establishment"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_establishmentId_fkey" FOREIGN KEY ("userId", "establishmentId") REFERENCES "Membership"("userId", "establishmentId") ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE "AuthEvent" ADD CONSTRAINT "AuthEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE "AuthEvent" ADD CONSTRAINT "AuthEvent_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;
