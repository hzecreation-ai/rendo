-- Ticket 058, seconde PR : le fuseau horaire du client n'est plus demandé, lu ni écrit (décision 25, ADR 006).
-- Les valeurs déjà gardées ne sont plus lisibles en SQL, ce qui est voulu et sans retour. PostgreSQL ne réécrit pas
-- la table (migration immédiate) : leurs octets ne partent du disque qu'à la réécriture des lignes. Les autres
-- colonnes ne changent pas.
-- À déployer seulement quand la première PR est en ligne (« Base de recette » de la fiche).
ALTER TABLE "Appointment" DROP COLUMN "clientTimeZone";
