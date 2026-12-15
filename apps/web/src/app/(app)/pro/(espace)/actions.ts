"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { PRO_LOGIN_PATH } from "../../../../auth/paths";
import { getAuth } from "../../../../auth/server";

/** Déconnexion (ticket 008, CA7) : la session est supprimée en base et le cookie effacé, puis retour à P1. */
export async function signOutAction(): Promise<void> {
  await getAuth().api.signOut({ headers: await headers() });
  redirect(PRO_LOGIN_PATH);
}
