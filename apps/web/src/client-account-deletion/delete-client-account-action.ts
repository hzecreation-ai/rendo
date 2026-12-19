"use server";

import { deleteClientAccount, getDb, verificationIdentifierHasher } from "@rdv/db";
import { RedirectType, notFound, redirect } from "next/navigation";
import { clientLoginPathWithReturn } from "../auth/client-return-path";
import { CLIENT_HOME_PATH } from "../auth/paths";
import { getSessionUser } from "../auth/server";
import { clearAuthCookies } from "../auth/session-cookies";
import { isClientAccountVisible } from "../server/feature-flags";
import type { DeleteClientAccountFormState } from "./delete-client-account-controls";
import { runClientAccountDeletion } from "./delete-client-account-flow";

/**
 * « Oui, supprimer mon compte » sur C7 (ticket 027-c, CA1 à CA4 ; maquette C7, critères 14 à 16). Le compte vient de
 * la session, jamais du formulaire (CA4). Interrupteur `CLIENT_ACCOUNT_VISIBLE` relu ici : éteint, rien ne part
 * (CA5). Sans session (expirée, ou fermée dans un autre onglet) : C6, avec retour sur C7.
 *
 * Suppression en une transaction (`deleteClientAccount`) ; les codes WhatsApp en attente du numéro sont retrouvés par
 * leur empreinte, avec la même clé que la connexion (`auth.ts`, BUG-019). Puis les cookies de session sont effacés et
 * la page « Votre compte est supprimé » s'ouvre (redirection qui remplace l'entrée de l'historique, aussi sans
 * JavaScript). Échec : l'encadré reste ouvert avec `clientAppointments.error.deleteFailed`. Compte qui porte un
 * espace professionnel (CA4) : le bouton n'est pas proposé ; un envoi forgé est refusé (« introuvable »), rien
 * n'est modifié.
 */
export async function deleteClientAccountAction(): Promise<DeleteClientAccountFormState> {
  if (!isClientAccountVisible()) notFound();
  const user = await getSessionUser();
  if (!user) redirect(clientLoginPathWithReturn(CLIENT_HOME_PATH));

  const { hash } = verificationIdentifierHasher({
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    NODE_ENV: process.env.NODE_ENV,
  });
  const outcome = await runClientAccountDeletion({
    deleteAccount: () => deleteClientAccount(getDb(), user.id, hash),
    clearSessionCookies: clearAuthCookies,
    logError: (message, details) => console.error(message, details),
  });
  if (outcome.kind === "refused") notFound();
  if (outcome.kind === "failed") return { error: "deleteFailed" };
  redirect(outcome.path, RedirectType.replace);
}
