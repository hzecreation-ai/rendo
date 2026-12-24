-- Ticket 058, seconde PR : le fuseau horaire du client n'est plus demandé, lu ni écrit (décision 25, ADR 006).
-- Efface pour de bon les valeurs déjà gardées, ce qui est voulu. Les autres colonnes ne changent pas.
-- À déployer seulement quand la première PR est en ligne (« Base de recette » de la fiche).
ALTER TABLE "Appointment" DROP COLUMN "clientTimeZone";
