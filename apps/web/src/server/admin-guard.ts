import { getDb } from "@rdv/db";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import {
  type AdminAccount,
  type AdminPurpose,
  findAdminAccount,
  isSecondFactorFresh,
} from "../admin/admin-account";
import { getAuth } from "../auth/server";
import { readAdminSettings } from "./admin-config";

/** Écran A1, saisie du code (page au ticket 059-k). */
export const ADMIN_VERIFICATION_PATH = "/admin/verification";

/**
 * Garde de l'écran A1 et de ses actions : l'administrateur, avec ou sans second facteur récent. Toute autre personne,
 * connectée ou non : « introuvable », comme une adresse qui n'existe pas. Rien n'est écrit au journal du serveur.
 */
export async function requireAdminAccount(): Promise<AdminAccount> {
  const account = await findAdminAccount({
    auth: getAuth(),
    db: getDb(),
    requestHeaders: await headers(),
    settings: readAdminSettings(),
  });
  if (!account) notFound();
  return account;
}

/**
 * Garde unique de l'administration (ticket 059-g ; ADR 010, partie 4), appelée par **chaque** page et **chaque** action :
 * une mise en page n'est pas recalculée à chaque navigation. `WRITE` pour toute action qui enregistre. Second facteur
 * absent ou trop ancien : renvoi vers A1.
 */
export async function requireAdmin(purpose: AdminPurpose): Promise<AdminAccount> {
  const account = await requireAdminAccount();
  if (!isSecondFactorFresh(account, purpose, new Date())) redirect(ADMIN_VERIFICATION_PATH);
  return account;
}

/**
 * Comme `requireAdmin("WRITE")`, mais rend `null` au lieu de renvoyer vers A1 : l'action peut alors garder la saisie de
 * l'écran et demander un nouveau code (texte `admin.code.again`). Tout autre compte : « introuvable ».
 */
export async function findAdminForWriting(): Promise<AdminAccount | null> {
  const account = await requireAdminAccount();
  return isSecondFactorFresh(account, "WRITE", new Date()) ? account : null;
}
