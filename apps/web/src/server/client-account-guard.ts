import { notFound, redirect } from "next/navigation";
import { clientLoginPathWithReturn } from "../auth/client-return-path";
import { getSessionUser, type SessionUser } from "../auth/server";
import { isClientAccountVisible } from "./feature-flags";

/**
 * Garde des pages du compte client (« Mes rendez-vous » et C4 ouvert depuis C7, ticket 027-b) : interrupteur
 * `CLIENT_ACCOUNT_VISIBLE` éteint → « introuvable » ; sans session → C6 avec `?retour=` (décision de l'architecte du
 * 2026-12-14, ADR 007 complément, point 1), qui ramène ici après la connexion. Chaque page et chaque action serveur
 * l'appellent : une mise en page n'est pas recalculée à chaque navigation.
 */
export async function requireClientAccountUser(returnPath: string): Promise<SessionUser> {
  if (!isClientAccountVisible()) notFound();
  const user = await getSessionUser();
  if (!user) redirect(clientLoginPathWithReturn(returnPath));
  return user;
}
