-- Ticket 027-f : état d'envoi des codes de connexion WhatsApp (numéro sans WhatsApp signalé après coup par le
-- webhook, erreur 131026). Aucun numéro en clair : "phoneKey" est une empreinte HMAC ; lignes gardées 24 heures.
-- CreateEnum
CREATE TYPE "AuthCodeMessageStatus" AS ENUM ('SENT', 'DELIVERED', 'READ', 'FAILED');

-- CreateTable
CREATE TABLE "AuthCodeMessage" (
    "id" UUID NOT NULL,
    "waMessageId" TEXT NOT NULL,
    "phoneKey" TEXT NOT NULL,
    "status" "AuthCodeMessageStatus" NOT NULL DEFAULT 'SENT',
    "errorCode" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "AuthCodeMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AuthCodeMessage_waMessageId_key" ON "AuthCodeMessage"("waMessageId");

-- CreateIndex
CREATE INDEX "AuthCodeMessage_phoneKey_createdAt_idx" ON "AuthCodeMessage"("phoneKey", "createdAt");

-- CreateIndex
CREATE INDEX "AuthCodeMessage_expiresAt_idx" ON "AuthCodeMessage"("expiresAt");

