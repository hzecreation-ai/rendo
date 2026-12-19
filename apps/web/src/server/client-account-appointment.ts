import { forClientAccount, getDb, type ManagedAppointment } from "@rdv/db";
import { cache } from "react";

/**
 * Rendez-vous de C4 ouvert depuis « Mes rendez-vous » (`/mes-rendez-vous/{id}`, ticket 027-b), lu **une seule fois
 * par requête** : la mise en page (thème du professionnel), le titre de l'onglet et la page partagent la même
 * lecture. `userId` vient toujours de la session. `null` : identifiant mal formé, rendez-vous d'un autre compte,
 * fiche sans le numéro prouvé du compte, professionnel en cours de suppression (la page répond « introuvable »).
 */
export const getClientAccountAppointment = cache(
  (userId: string, appointmentId: string): Promise<ManagedAppointment | null> =>
    forClientAccount(getDb(), userId).findAppointment(appointmentId),
);
