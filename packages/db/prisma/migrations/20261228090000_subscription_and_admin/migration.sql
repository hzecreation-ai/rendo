-- Ticket 059-b (ADR 010, parties 1 et 8) : registre des paiements (deux formules, décision 59), des jours offerts et des
-- activations de la visio, suspensions à la main, journal de l'administration, e-mails d'abonnement, second facteur.
-- Seule migration du chantier 059.
-- Additive : tables et types nouveaux, une colonne avec valeur par défaut et une colonne facultative. Le code déjà en
-- ligne continue de fonctionner avec cette base.

-- CreateEnum
CREATE TYPE "SubscriptionState" AS ENUM ('NOT_OPEN', 'TRIAL', 'ACTIVE', 'GRACE', 'SUSPENDED_UNPAID', 'SUSPENDED_MANUALLY', 'DELETING');

-- CreateEnum
CREATE TYPE "SubscriptionEntryKind" AS ENUM ('PAYMENT', 'EXTENSION', 'VIDEO_ACTIVATED');

-- CreateEnum
CREATE TYPE "SubscriptionPlan" AS ENUM ('WITHOUT_VIDEO', 'WITH_VIDEO');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'BANK_TRANSFER');

-- CreateEnum
CREATE TYPE "Currency" AS ENUM ('MAD');

-- CreateEnum
CREATE TYPE "AdminActionKind" AS ENUM ('ACCESS_GRANTED', 'CODE_REFUSED', 'SECOND_FACTOR_SET_UP', 'PAYMENT_RECORDED', 'EXTENSION_GRANTED', 'VIDEO_ACTIVATED', 'ENTRY_VOIDED', 'SUSPENDED', 'REACTIVATED');

-- CreateEnum
CREATE TYPE "SubscriptionNoticeKind" AS ENUM ('OPENED', 'REMINDER_7', 'REMINDER_1', 'GRACE', 'SUSPENDED_UNPAID', 'SUSPENDED_MANUALLY', 'PAYMENT_RECEIVED');

-- CreateEnum
CREATE TYPE "SubscriptionNoticeStatus" AS ENUM ('PLANNED', 'SENT', 'FAILED');

-- AlterTable
ALTER TABLE "Session" ADD COLUMN "adminVerifiedAt" TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "User" ADD COLUMN "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "TwoFactor" (
    "id" UUID NOT NULL,
    "secret" TEXT NOT NULL,
    "backupCodes" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT true,
    "failedVerificationCount" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMPTZ(3),

    CONSTRAINT "TwoFactor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubscriptionEntry" (
    "id" UUID NOT NULL,
    "number" SERIAL NOT NULL,
    "professionalId" UUID,
    "kind" "SubscriptionEntryKind" NOT NULL,
    "submissionKey" UUID NOT NULL,
    "recordedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voidedAt" TIMESTAMPTZ(3),
    "voidReason" TEXT,
    "plan" "SubscriptionPlan",
    "months" INTEGER,
    "amountCentimes" INTEGER,
    "currency" "Currency",
    "method" "PaymentMethod",
    "receivedOn" DATE,
    "note" TEXT,
    "days" INTEGER,
    "reason" TEXT,

    CONSTRAINT "SubscriptionEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubscriptionSuspension" (
    "id" UUID NOT NULL,
    "professionalId" UUID NOT NULL,
    "suspendedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reason" TEXT NOT NULL,
    "liftedAt" TIMESTAMPTZ(3),

    CONSTRAINT "SubscriptionSuspension_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminAction" (
    "id" UUID NOT NULL,
    "occurredAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kind" "AdminActionKind" NOT NULL,
    "actorUserId" UUID NOT NULL,
    "professionalId" UUID,
    "targetId" UUID,
    "dueBefore" DATE,
    "dueAfter" DATE,
    "statusBefore" "SubscriptionState",
    "statusAfter" "SubscriptionState",

    CONSTRAINT "AdminAction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubscriptionNotice" (
    "id" UUID NOT NULL,
    "professionalId" UUID NOT NULL,
    "kind" "SubscriptionNoticeKind" NOT NULL,
    "eventKey" TEXT NOT NULL,
    "status" "SubscriptionNoticeStatus" NOT NULL DEFAULT 'PLANNED',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastAttemptAt" TIMESTAMPTZ(3),
    "sentAt" TIMESTAMPTZ(3),

    CONSTRAINT "SubscriptionNotice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TwoFactor_userId_key" ON "TwoFactor"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionEntry_number_key" ON "SubscriptionEntry"("number");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionEntry_submissionKey_key" ON "SubscriptionEntry"("submissionKey");

-- CreateIndex
CREATE INDEX "SubscriptionEntry_professionalId_number_idx" ON "SubscriptionEntry"("professionalId", "number");

-- CreateIndex
CREATE INDEX "SubscriptionSuspension_professionalId_suspendedAt_idx" ON "SubscriptionSuspension"("professionalId", "suspendedAt");

-- CreateIndex
CREATE INDEX "AdminAction_occurredAt_idx" ON "AdminAction"("occurredAt");

-- CreateIndex
CREATE INDEX "AdminAction_professionalId_occurredAt_idx" ON "AdminAction"("professionalId", "occurredAt");

-- CreateIndex
CREATE INDEX "AdminAction_targetId_idx" ON "AdminAction"("targetId");

-- CreateIndex
CREATE INDEX "SubscriptionNotice_lastAttemptAt_idx" ON "SubscriptionNotice"("lastAttemptAt");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionNotice_professionalId_kind_eventKey_key" ON "SubscriptionNotice"("professionalId", "kind", "eventKey");

-- AddForeignKey
ALTER TABLE "TwoFactor" ADD CONSTRAINT "TwoFactor_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionEntry" ADD CONSTRAINT "SubscriptionEntry_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "Professional"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionSuspension" ADD CONSTRAINT "SubscriptionSuspension_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "Professional"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminAction" ADD CONSTRAINT "AdminAction_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "Professional"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionNotice" ADD CONSTRAINT "SubscriptionNotice_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "Professional"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ---------------------------------------------------------------------------------------------------
-- Ajouté à la main : règles que Prisma ne sait pas décrire.
-- Une contrainte CHECK laisse passer un résultat NULL : chaque champ obligatoire est donc testé par IS NOT NULL.
-- ---------------------------------------------------------------------------------------------------

-- Un paiement a une formule, une durée de 1 ou 12 mois, un montant positif, une monnaie, un moyen et une date de réception,
-- et aucun champ d'une prolongation.
ALTER TABLE "SubscriptionEntry" ADD CONSTRAINT "SubscriptionEntry_payment_fields_check"
  CHECK ("kind" <> 'PAYMENT' OR (
    "plan" IS NOT NULL
    AND "months" IS NOT NULL AND "months" IN (1, 12)
    AND "amountCentimes" IS NOT NULL AND "amountCentimes" > 0
    AND "currency" IS NOT NULL AND "method" IS NOT NULL AND "receivedOn" IS NOT NULL
    AND "days" IS NULL AND "reason" IS NULL
  ));

-- Une prolongation a de 1 à 365 jours et un motif non vide, et aucun champ d'un paiement.
ALTER TABLE "SubscriptionEntry" ADD CONSTRAINT "SubscriptionEntry_extension_fields_check"
  CHECK ("kind" <> 'EXTENSION' OR (
    "days" IS NOT NULL AND "days" BETWEEN 1 AND 365
    AND "reason" IS NOT NULL AND "reason" ~ '\S'
    AND "plan" IS NULL AND "months" IS NULL AND "amountCentimes" IS NULL AND "currency" IS NULL
    AND "method" IS NULL AND "receivedOn" IS NULL AND "note" IS NULL
  ));

-- Une activation de la visio en cours de période n'a que son motif : le complément se règle hors de l'appli.
ALTER TABLE "SubscriptionEntry" ADD CONSTRAINT "SubscriptionEntry_video_activated_fields_check"
  CHECK ("kind" <> 'VIDEO_ACTIVATED' OR (
    "reason" IS NOT NULL AND "reason" ~ '\S'
    AND "plan" IS NULL AND "months" IS NULL AND "amountCentimes" IS NULL AND "currency" IS NULL
    AND "method" IS NULL AND "receivedOn" IS NULL AND "note" IS NULL AND "days" IS NULL
  ));

-- Pas de motif d'annulation sans annulation ; pas d'annulation sans motif, sauf une fois le compte effacé.
ALTER TABLE "SubscriptionEntry" ADD CONSTRAINT "SubscriptionEntry_void_check"
  CHECK (
    ("voidedAt" IS NULL AND "voidReason" IS NULL)
    OR ("voidedAt" IS NOT NULL AND "voidReason" IS NOT NULL AND "voidReason" ~ '\S')
    OR ("voidedAt" IS NOT NULL AND "voidReason" IS NULL AND "professionalId" IS NULL)
  );

-- Compte effacé : seuls restent des paiements, sans texte libre (besoin 10.8). Supprimer un professionnel sans passer par
-- `eraseAccountForJob` échoue s'il a des lignes à nettoyer, au lieu de laisser un texte qui peut le nommer.
ALTER TABLE "SubscriptionEntry" ADD CONSTRAINT "SubscriptionEntry_erased_account_check"
  CHECK ("professionalId" IS NOT NULL
    OR ("kind" = 'PAYMENT' AND "note" IS NULL AND "voidReason" IS NULL));

-- Suspension : motif non vide, fin jamais avant le début, une seule ouverte par professionnel.
ALTER TABLE "SubscriptionSuspension" ADD CONSTRAINT "SubscriptionSuspension_reason_check"
  CHECK ("reason" ~ '\S');
ALTER TABLE "SubscriptionSuspension" ADD CONSTRAINT "SubscriptionSuspension_dates_check"
  CHECK ("liftedAt" IS NULL OR "liftedAt" >= "suspendedAt");
CREATE UNIQUE INDEX "SubscriptionSuspension_one_open_key" ON "SubscriptionSuspension"("professionalId")
  WHERE "liftedAt" IS NULL;

-- Trois essais au plus pour un e-mail d'abonnement (ADR 010, partie 6).
ALTER TABLE "SubscriptionNotice" ADD CONSTRAINT "SubscriptionNotice_attempts_check"
  CHECK ("attempts" BETWEEN 0 AND 3);
