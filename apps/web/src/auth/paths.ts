import { type DbClient, findProfessionalByUserId, type Professional } from "@rdv/db";

/** Écran P1, connexion et inscription du professionnel (ADR 007, architecture partie 7.0). */
export const PRO_LOGIN_PATH = "/pro/connexion";

/** Agenda, accueil de l'espace du professionnel (écran provisoire jusqu'au ticket 016). */
export const PRO_HOME_PATH = "/pro";

/** Écran P2 « Votre profil » (écran provisoire jusqu'au ticket 009). */
export const PRO_PROFILE_PATH = "/pro/profil";

/**
 * Page d'arrivée d'une personne connectée (ticket 008, CA4) : P2 tant que son profil de professionnel
 * n'existe pas (première connexion, ou profil pas encore rempli), l'agenda ensuite.
 */
export async function professionalHomePath(db: DbClient, userId: string): Promise<string> {
  return homePathOf(await findProfessionalByUserId(db, userId));
}

/** Même règle, pour un profil déjà lu (`null` : pas encore de profil). */
export function homePathOf(professional: Professional | null): string {
  return professional ? PRO_HOME_PATH : PRO_PROFILE_PATH;
}
