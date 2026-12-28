import { type CalendarDay, type SubscriptionStatus, isStartingSoon } from "@rdv/domain";

/**
 * Règles de « Supprimer mon compte » sur P11 (ticket 036 ; maquette `p11-votre-compte.md`, parties 8 et 9 ; règle [P]
 * S-059 du PO) qui ne dépendent ni de React ni de la base : paramètres d'adresse, lignes de l'encadré de
 * confirmation, page d'après, et décision de l'action « Oui ». Testées sans base (`delete-account-flow.test.ts`).
 */

/** Paramètre de l'adresse de P11 qui ouvre la confirmation sans JavaScript (`?supprimer`, maquette P11, CA 7). */
export const DELETE_ACCOUNT_CONFIRM_PARAM = "supprimer";

/** Vrai si la confirmation doit s'ouvrir d'emblée (`?supprimer` dans l'adresse). */
export function isDeleteAccountConfirmRequested(
  params: Readonly<Record<string, string | string[] | undefined>>,
): boolean {
  return params[DELETE_ACCOUNT_CONFIRM_PARAM] !== undefined;
}

/**
 * Page « Votre compte est en cours de suppression » (maquette `suppression-compte.md`, partie 2.2), dans l'identité du
 * produit : la session est fermée. Sous `/pro/` : jamais proposée aux moteurs de recherche, et aucun lien de
 * professionnel ne peut la cacher.
 */
export const ACCOUNT_DELETED_PATH = "/pro/compte-supprime";

/** Paramètre de la page d'après : montrer `accountDeleted.clients` (messages d'annulation réellement planifiés). */
export const CLIENTS_NOTIFIED_PARAM = "messages";

/** Adresse de la page d'après ; la phrase sur les clients seulement si un message d'annulation partira vraiment. */
export function pathAfterAccountDeletion(areClientsNotified: boolean): string {
  return areClientsNotified ? `${ACCOUNT_DELETED_PATH}?${CLIENTS_NOTIFIED_PARAM}=1` : ACCOUNT_DELETED_PATH;
}

/** Vrai si l'adresse de la page d'après annonce des messages d'annulation (`?messages=1`). */
export function areClientsNotified(params: Readonly<Record<string, string | string[] | undefined>>): boolean {
  const value = params[CLIENTS_NOTIFIED_PARAM];
  return (Array.isArray(value) ? value[0] : value) === "1";
}

/** Ce que l'encadré sait au moment de son ouverture (`getAccountDeletionSummary`). */
export interface DeleteAccountSummary {
  upcomingCount: number;
  nextUpcomingStartsAt: Date | null;
  clientCount: number;
}

/**
 * Une ligne de l'encadré, dans l'ordre de la fiche : `upcoming` (+ `soon`) ou `noUpcoming` ; `message` ou `noMessage`
 * (seulement s'il y a des rendez-vous à venir) ; `erase` ; `subscription` (abonnement actif, ticket 059-o) ; `final`.
 */
export type DeleteConfirmLine =
  | { key: "upcoming"; n: number }
  | { key: "soon"; n: number; startsAt: Date }
  | { key: "noUpcoming" }
  | { key: "message" }
  | { key: "noMessage" }
  | { key: "erase"; n: number }
  | { key: "subscription"; dueOn: CalendarDay }
  | { key: "final" };

/**
 * Lignes de l'encadré de confirmation (maquette P11, CA 8 ; S-059 ; S-046 : on n'annonce l'envoi du message que s'il
 * partira vraiment, c'est-à-dire si l'interrupteur `REMINDERS_VISIBLE` est allumé).
 */
export function deleteConfirmLines(
  summary: DeleteAccountSummary,
  now: Date,
  areRemindersVisible: boolean,
  subscription: Pick<SubscriptionStatus, "state" | "dueOn"> | null,
): DeleteConfirmLine[] {
  const lines: DeleteConfirmLine[] = [];
  const n = summary.upcomingCount;
  if (n > 0) {
    lines.push({ key: "upcoming", n });
    const next = summary.nextUpcomingStartsAt;
    if (next && isStartingSoon(next, now)) lines.push({ key: "soon", n, startsAt: next });
    lines.push({ key: areRemindersVisible ? "message" : "noMessage" });
  } else {
    lines.push({ key: "noUpcoming" });
  }
  lines.push({ key: "erase", n: summary.clientCount });
  // Seulement l'état actif (059-o, CA2). Un compte suspendu à la main peut pourtant avoir du temps payé : question au PO
  // dans la fiche.
  if (subscription?.state === "ACTIVE" && subscription.dueOn !== null) {
    lines.push({ key: "subscription", dueOn: subscription.dueOn });
  }
  lines.push({ key: "final" });
  return lines;
}

/** Issue du premier temps, telle que l'écran en a besoin. */
export interface AccountDeletionRequest {
  plannedMessageCount: number;
}

export interface DeleteAccountServices {
  /** Premier temps de la suppression, pour le professionnel **de la session** (CA2, CA7). */
  requestDeletion(): Promise<AccountDeletionRequest>;
  /** Le compte n'existe plus (second envoi après l'effacement, très rare) : même suite qu'une réussite. */
  isAccountGone(error: unknown): boolean;
  /** Efface les cookies de session du navigateur (les sessions sont déjà supprimées en base). */
  clearSessionCookies(): Promise<void>;
  /** Journal du serveur : ni nom, ni adresse, ni message d'une erreur de la base. */
  logError(message: string, details: Record<string, string>): void;
}

export type DeleteAccountOutcome = { kind: "deleted"; path: string } | { kind: "failed" };

/**
 * « Oui, supprimer mon compte » (maquette P11, CA 9) : premier temps, puis cookies de session effacés et page d'après.
 * Échec (base injoignable…) : rien n'est annulé (une seule transaction) et l'encadré affiche `error.deleteFailed`.
 */
export async function runAccountDeletion(
  services: DeleteAccountServices,
  areRemindersVisible: boolean,
): Promise<DeleteAccountOutcome> {
  let plannedMessageCount = 0;
  try {
    ({ plannedMessageCount } = await services.requestDeletion());
  } catch (error) {
    if (!services.isAccountGone(error)) {
      services.logError("P11 : suppression du compte impossible", {
        error: error instanceof Error ? error.name : "inconnue",
      });
      return { kind: "failed" };
    }
  }
  await services.clearSessionCookies();
  return { kind: "deleted", path: pathAfterAccountDeletion(areRemindersVisible && plannedMessageCount > 0) };
}
