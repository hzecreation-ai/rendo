"use server";

import { deletePushSubscription, getDb } from "@rdv/db";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { PRO_LOGIN_PATH } from "../../../../auth/paths";
import { getAuth, getSessionUser } from "../../../../auth/server";
import { PUSH_ENDPOINT_FIELD } from "../../../../push/sign-out-fields";

/**
 * Déconnexion (ticket 008, CA7) : la session est supprimée en base et le cookie effacé, puis retour à P1.
 * Ticket 024 : l'appareil d'où l'on se déconnecte ne reçoit plus les notifications (adresse envoyée par le
 * formulaire, retirée pour ce compte seulement ; un échec n'empêche pas la déconnexion).
 */
export async function signOutAction(formData?: FormData): Promise<void> {
  const endpoint = formData?.get(PUSH_ENDPOINT_FIELD);
  if (typeof endpoint === "string" && endpoint !== "" && endpoint.length <= 2048) {
    try {
      const user = await getSessionUser();
      if (user) await deletePushSubscription(getDb(), user.id, endpoint);
    } catch (error) {
      console.error("Déconnexion : appareil non retiré des notifications", {
        name: (error as Error | null)?.name,
      });
    }
  }
  await getAuth().api.signOut({ headers: await headers() });
  redirect(PRO_LOGIN_PATH);
}
