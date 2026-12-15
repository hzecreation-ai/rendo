import { type DbClient, type ProAccount, findProAccountByUserId } from "@rdv/db";
import { type ProOnboardingStep, getProOnboardingStep } from "@rdv/domain";
import { BACK_FROM_SLOTS_PARAM, BACK_FROM_SLOTS_VALUE } from "./back-from-slots";

/** Écran P1, connexion et inscription du professionnel (ADR 007, architecture partie 7.0). */
export const PRO_LOGIN_PATH = "/pro/connexion";

/** Agenda, accueil de l'espace du professionnel (écran provisoire jusqu'au ticket 016). */
export const PRO_HOME_PATH = "/pro";

/** Écran P2 « Votre profil » (ticket 009), première étape de la mise en route. */
export const PRO_PROFILE_PATH = "/pro/profil";

/** Écran P3 « Vos créneaux » (ticket 010), deuxième étape de la mise en route. */
export const PRO_SLOTS_PATH = "/pro/creneaux";

/**
 * P2 rouvert depuis « Retour » de P3 (ticket 010) : un profil complet n'est alors pas renvoyé à l'agenda, pour
 * corriger son nom, son métier ou son numéro pendant la mise en route.
 */
export const PRO_PROFILE_FROM_SLOTS_PATH = `${PRO_PROFILE_PATH}?${BACK_FROM_SLOTS_PARAM}=${BACK_FROM_SLOTS_VALUE}`;

/** Écran ouvert après P2 : P3 « Vos créneaux » (ticket 010). */
export const PRO_AFTER_PROFILE_PATH = PRO_SLOTS_PATH;

/** Écran P4 « Votre lien » (ticket 011), tel qu'ouvert depuis le menu de l'espace. */
export const PRO_LINK_PATH = "/pro/lien";

/**
 * P4 au premier passage, troisième étape de la mise en route (ticket 011) : `/pro/lien?depuis=creneaux`. Seule
 * cette adresse montre « Votre lien est prêt », l'étape 3 sur 3 et « Aller à votre agenda ».
 */
export const PRO_LINK_FIRST_VISIT_PATH = `${PRO_LINK_PATH}?${BACK_FROM_SLOTS_PARAM}=${BACK_FROM_SLOTS_VALUE}`;

/** Écran ouvert après P3 au premier passage : P4 « Votre lien » (ticket 011). */
export const PRO_AFTER_SLOTS_PATH = PRO_LINK_FIRST_VISIT_PATH;

/**
 * Le numéro doit-il être prouvé par un code WhatsApp ? Toujours non au ticket 009 (numéro déclaré) ; l'interrupteur
 * `PRO_WHATSAPP_LOGIN_VISIBLE` du ticket 040-a le posera.
 */
export const IS_PRO_PHONE_PROOF_REQUIRED = false;

/** Où en est le professionnel connecté (ADR 005, complément 2, point 7). Compte introuvable : rien de fait. */
export function onboardingStepOf(account: ProAccount | null): ProOnboardingStep {
  return getProOnboardingStep({
    hasProfessional: account?.professional != null,
    hasProvenEmail: account?.hasProvenEmail ?? false,
    hasProvenPhone: account?.hasProvenPhone ?? false,
    hasDeclaredPhone: account?.professional?.declaredPhoneE164 != null,
    isPhoneProofRequired: IS_PRO_PHONE_PROOF_REQUIRED,
  });
}

/**
 * Page d'arrivée d'une personne connectée (ticket 008, CA4 ; ticket 009, CA6) : P2 tant qu'il manque le profil ou
 * le numéro (compte créé avant le ticket 009, mise en route interrompue), l'agenda ensuite.
 */
export async function professionalHomePath(db: DbClient, userId: string): Promise<string> {
  return homePathOf(await findProAccountByUserId(db, userId));
}

/** Même règle, pour un compte déjà lu. */
export function homePathOf(account: ProAccount | null): string {
  return onboardingStepOf(account).step === "READY" ? PRO_HOME_PATH : PRO_PROFILE_PATH;
}
