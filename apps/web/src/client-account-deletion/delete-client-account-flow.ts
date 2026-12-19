import type { ClientAccountDeletionOutcome } from "@rdv/db";

/**
 * Règles de « Supprimer mon compte » sur C7 (ticket 027-c ; maquette `c7-mes-rendez-vous.md`, partie 2.5 et critères
 * 14 à 16) qui ne dépendent ni de React ni de la base : paramètre d'adresse, page d'après et décision de l'action
 * « Oui ». Testées sans base (`delete-client-account-flow.test.ts`).
 */

/** Paramètre de l'adresse de C7 qui ouvre la confirmation sans JavaScript (`?supprimer`, critère 14). */
export const DELETE_CLIENT_ACCOUNT_CONFIRM_PARAM = "supprimer";

/** Vrai si la confirmation doit s'ouvrir d'emblée (`?supprimer` dans l'adresse). */
export function isDeleteClientAccountConfirmRequested(
  params: Readonly<Record<string, string | string[] | undefined>>,
): boolean {
  return params[DELETE_CLIENT_ACCOUNT_CONFIRM_PARAM] !== undefined;
}

/**
 * Adresse de C7 avec la confirmation ouverte (lien « Supprimer mon compte » sans JavaScript), en gardant les autres
 * paramètres de la page (par exemple le nombre de rendez-vous passés montrés).
 */
export function withDeleteConfirmOpen(pagePath: string): string {
  const [path = "", query = ""] = pagePath.split("?", 2);
  const params = new URLSearchParams(query);
  params.delete(DELETE_CLIENT_ACCOUNT_CONFIRM_PARAM);
  const rest = params.toString();
  return `${path}?${rest ? `${rest}&` : ""}${DELETE_CLIENT_ACCOUNT_CONFIRM_PARAM}`;
}

/** Adresse de C7 sans la confirmation (« Non, garder mon compte » sans JavaScript). */
export function withDeleteConfirmClosed(pagePath: string): string {
  const [path = "", query = ""] = pagePath.split("?", 2);
  const params = new URLSearchParams(query);
  params.delete(DELETE_CLIENT_ACCOUNT_CONFIRM_PARAM);
  const rest = params.toString();
  return rest ? `${path}?${rest}` : path;
}

/**
 * Page « Votre compte est supprimé » (maquette C7, planche 4c), identité du produit, sans session. Adresse de premier
 * niveau réservée (`RESERVED_SLUGS`) : aucun lien de professionnel ne peut la prendre.
 */
export const CLIENT_ACCOUNT_DELETED_PATH = "/compte-supprime";

export interface DeleteClientAccountServices {
  /** Suppression du compte **de la session** (jamais une valeur envoyée par le navigateur, CA4). */
  deleteAccount(): Promise<ClientAccountDeletionOutcome>;
  /** Efface les cookies de session du navigateur (les sessions sont déjà supprimées en base). */
  clearSessionCookies(): Promise<void>;
  /** Journal du serveur : ni numéro, ni adresse, ni message d'une erreur de la base. */
  logError(message: string, details: Record<string, string>): void;
}

export type DeleteClientAccountOutcome = { kind: "deleted"; path: string } | { kind: "failed" };

/**
 * « Oui, supprimer mon compte » (critère 15) : suppression en une transaction, puis cookies de session effacés et page
 * d'après. Compte déjà parti (second envoi) : même suite qu'une réussite. Compte qui porte aussi un espace
 * professionnel (décision 33) : ses fiches sont détachées, mais sa session reste (elle sert aussi à son espace) ; la
 * page d'après est la même (l'encadré ne change pas, critère 16). Échec : rien n'est effacé, l'encadré affiche
 * `error.deleteFailed`.
 */
export async function runClientAccountDeletion(
  services: DeleteClientAccountServices,
): Promise<DeleteClientAccountOutcome> {
  let outcome: ClientAccountDeletionOutcome;
  try {
    outcome = await services.deleteAccount();
  } catch (error) {
    services.logError("C7 : suppression du compte client impossible", {
      error: error instanceof Error ? error.name : "inconnue",
    });
    return { kind: "failed" };
  }
  if (outcome.kind !== "DETACHED") await services.clearSessionCookies();
  return { kind: "deleted", path: CLIENT_ACCOUNT_DELETED_PATH };
}
