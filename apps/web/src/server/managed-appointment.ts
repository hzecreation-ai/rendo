import { findManagedAppointment, getDb, hashAccessToken, type ManagedAppointment } from "@rdv/db";
import { cache } from "react";

/**
 * Rendez-vous de l'écran C4 (`/rdv/{jeton}`, ticket 021-e) lu **une seule fois par requête** : le titre de l'onglet
 * (`generateMetadata`) et la page partagent la même lecture. `null` : lien inconnu, mal formé, expiré, d'un autre
 * usage, ou professionnel en cours de suppression (la page dit seulement « lien plus valable »).
 */
export const getManagedAppointment = cache(async (token: string): Promise<ManagedAppointment | null> => {
  const tokenHash = hashAccessToken(token);
  return tokenHash ? findManagedAppointment(getDb(), tokenHash, new Date()) : null;
});
