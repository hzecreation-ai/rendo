-- Ticket 009 (ADR 005, complément 2) : numéro WhatsApp déclaré du professionnel, et contraintes des identifiants
-- de connexion.

-- AlterTable
ALTER TABLE "Professional" ADD COLUMN "declaredPhoneE164" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Professional_declaredPhoneE164_key" ON "Professional"("declaredPhoneE164");

-- ---------------------------------------------------------------------------------------------------
-- Ajouté à la main : règles que Prisma ne sait pas décrire.
-- ---------------------------------------------------------------------------------------------------

-- Numéro déclaré sur P2 (sans code) : mobile marocain seulement, au format international (+2126… ou +2127…).
ALTER TABLE "Professional" ADD CONSTRAINT "Professional_declaredPhoneE164_format_check"
  CHECK ("declaredPhoneE164" ~ '^\+212[67][0-9]{8}$');

-- Numéro de connexion (prouvé par un code WhatsApp) : toujours vérifié, au format E.164 (le client peut avoir
-- un numéro étranger). Un numéro non vérifié n'a pas sa place ici : la connexion par WhatsApp le lirait.
ALTER TABLE "User" ADD CONSTRAINT "User_phoneNumber_verified_check"
  CHECK ("phoneNumber" IS NULL OR "phoneNumberVerified" IS TRUE);
ALTER TABLE "User" ADD CONSTRAINT "User_phoneNumber_format_check"
  CHECK ("phoneNumber" ~ '^\+[1-9][0-9]{7,14}$');

-- Adresse e-mail toujours en minuscules, sans espaces autour (une adresse = un compte). Les adresses déjà
-- enregistrées sont d'abord remises dans cette forme.
UPDATE "User" SET "email" = lower(btrim("email")) WHERE "email" <> lower(btrim("email"));
ALTER TABLE "User" ADD CONSTRAINT "User_email_normalized_check"
  CHECK ("email" = lower(btrim("email")));
