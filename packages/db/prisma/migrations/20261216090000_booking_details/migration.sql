-- Ticket 015 : réservation par le client sans compte (écrans C2 et C3 ; réponses de l'architecte du 2026-12-15).
-- - `bookedName` : nom tapé sur C2 pour ce rendez-vous (la fiche `Client` garde son premier nom) ; les rendez-vous
--   déjà enregistrés (démonstration, recette) reçoivent le nom de leur fiche ;
-- - `bookingKey` : clé de réservation, unique, contre les doubles envois du même formulaire ;
-- - `clientTimeZone` devient facultatif (inconnu quand le navigateur n'a pas de JavaScript).

-- AlterTable
ALTER TABLE "Appointment" ADD COLUMN "bookedName" TEXT,
ADD COLUMN "bookingKey" UUID,
ALTER COLUMN "clientTimeZone" DROP NOT NULL;

UPDATE "Appointment" AS a SET "bookedName" = COALESCE(NULLIF(left(btrim(c."displayName"), 60), ''), '?')
FROM "Client" AS c WHERE c."id" = a."clientId";

ALTER TABLE "Appointment" ALTER COLUMN "bookedName" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Appointment_bookingKey_key" ON "Appointment"("bookingKey");

-- ---------------------------------------------------------------------------------------------------
-- Ajouté à la main : règle que Prisma ne sait pas décrire.
-- ---------------------------------------------------------------------------------------------------

-- Nom de 1 à 60 caractères. La base compte en points de code, jamais plus que JavaScript (qui compte un emoji pour
-- deux) : elle n'est jamais plus stricte que le code.
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_bookedName_length_check"
  CHECK (char_length("bookedName") BETWEEN 1 AND 60);
