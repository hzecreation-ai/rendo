import { type AdminSessionFacts, type DbClient, findAdminSession } from "@rdv/db";
import type { Auth } from "../auth/auth";
import { type AdminSettings, isAdminEmail } from "../server/admin-config";

/**
 * Compte administrateur et fraîcheur du second facteur (ticket 059-g ; ADR 010, partie 4), sans rien de Next.js : la
 * garde des pages et des actions est `server/admin-guard.ts`.
 */

const MINUTE_MS = 60 * 1000;

/** Durée d'un accès après un code. */
export const ADMIN_ACCESS_MS = 2 * 60 * MINUTE_MS;
/** Âge du code au-delà duquel une action qui écrit en redemande un. */
export const ADMIN_WRITE_MS = 15 * MINUTE_MS;

/** `READ` : afficher ; `WRITE` : toute action qui enregistre quelque chose. */
export type AdminPurpose = "READ" | "WRITE";

export interface AdminAccount {
  userId: string;
  sessionId: string;
  secondFactor: AdminSessionFacts["secondFactor"];
  secondFactorId: string | null;
  adminVerifiedAt: Date | null;
}

export interface AdminAccountDependencies {
  auth: Auth;
  db: DbClient;
  /** En-têtes de la requête (cookies). */
  requestHeaders: Headers;
  settings: AdminSettings;
}

/**
 * La personne connectée, si elle est l'administrateur : adresse désignée par `ADMIN_EMAIL` **et** prouvée. Sinon
 * `null`, sans dire pourquoi : l'appelant répond « introuvable » dans tous les cas. Ne dit rien du second facteur.
 */
export async function findAdminAccount(deps: AdminAccountDependencies): Promise<AdminAccount | null> {
  if (deps.settings.adminEmail === null) return null;
  // Lecture seule : prolonger la session est le rôle du relais (`proxy.ts`), qui peut écrire le cookie.
  const current = await deps.auth.api.getSession({
    headers: deps.requestHeaders,
    query: { disableRefresh: true },
  });
  if (!current) return null;
  const { id: sessionId, userId } = current.session;
  const facts = await findAdminSession(deps.db, { sessionId, userId });
  if (!facts || !facts.isEmailVerified || !isAdminEmail(deps.settings, facts.email)) return null;
  const { secondFactor, secondFactorId, adminVerifiedAt } = facts;
  return { userId, sessionId, secondFactor, secondFactorId, adminVerifiedAt };
}

/** Second facteur en place, et code assez récent pour ce que la personne veut faire (limite comprise). */
export function isSecondFactorFresh(
  { secondFactor, adminVerifiedAt }: Pick<AdminAccount, "secondFactor" | "adminVerifiedAt">,
  purpose: AdminPurpose,
  now: Date,
): boolean {
  if (secondFactor !== "ACTIVE" || adminVerifiedAt === null) return false;
  const maxAgeMs = purpose === "WRITE" ? ADMIN_WRITE_MS : ADMIN_ACCESS_MS;
  return now.getTime() - adminVerifiedAt.getTime() <= maxAgeMs;
}
