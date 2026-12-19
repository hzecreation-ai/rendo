"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { CLIENT_LOGIN_PATH } from "../../../../auth/paths";
import { getAuth } from "../../../../auth/server";

/**
 * « Se déconnecter » de C7 (ticket 027-b, CA5 ; maquette, critère 9) : sans confirmation, la session est supprimée en
 * base et le cookie effacé, puis C6. Le client n'a pas de notifications sur l'appareil : rien d'autre à couper.
 */
export async function clientSignOutAction(): Promise<void> {
  try {
    await getAuth().api.signOut({ headers: await headers() });
  } catch (error) {
    // Session déjà fermée (autre onglet, expirée) : rien à fermer, on va quand même sur C6.
    console.error("C7 : déconnexion sans session ouverte", { name: (error as Error | null)?.name });
  }
  redirect(CLIENT_LOGIN_PATH);
}
