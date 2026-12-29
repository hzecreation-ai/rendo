-- Ticket 060 (décision 63) : pendant la mise en route, le lien de réservation suit le nom corrigé.
-- Additive : une colonne avec valeur par défaut. Les comptes existants reçoivent `false` : leur lien ne bouge pas. Le
-- code déjà en ligne continue de fonctionner avec cette base.

-- AlterTable
ALTER TABLE "Professional" ADD COLUMN "isSlugFollowingName" BOOLEAN NOT NULL DEFAULT false;
