import { type DbClient, type ProAccount, findProAccountByUserId } from "@rdv/db";
import { type ProOnboardingStep, getProOnboardingStep } from "@rdv/domain";
import { BACK_FROM_SLOTS_PARAM, BACK_FROM_SLOTS_VALUE } from "./back-from-slots";
import {
  ACCOUNT_SAVED_VALUE,
  FROM_PARAM,
  FROM_SETTINGS_VALUE,
  LANGUAGE_CHANGED_PARAM,
  LANGUAGE_CHANGED_VALUE,
  SAVED_PARAM,
  SLOTS_SAVED_VALUE,
  WHATSAPP_CHANGED_VALUE,
} from "../pro-settings/settings-flow";

/** Écran P1, connexion et inscription du professionnel (ADR 007, architecture partie 7.0). */
export const PRO_LOGIN_PATH = "/pro/connexion";

/** Écran C6, connexion et création du compte client (ticket 027-a ; architecture, partie 7.1). */
export const CLIENT_LOGIN_PATH = "/connexion";

/** Écran C7 « Mes rendez-vous » (ticket 027-b), où arrive le client connecté. */
export const CLIENT_HOME_PATH = "/mes-rendez-vous";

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

/** Écran P7 « Vos clients » (ticket 019), défini avec les autres adresses de P7 et P8. */
export { PRO_CLIENTS_PATH } from "../pro-clients/clients-flow";

/** Écran P4 « Votre lien » (ticket 011), ouvert depuis l'agenda (ticket 011-b). Une seule version. */
export const PRO_LINK_PATH = "/pro/lien";

/** Écran P9 « Réglages » (ticket 020), ouvert par l'entrée « Réglages » du menu. */
export const PRO_SETTINGS_PATH = "/pro/reglages";

/** P3 « Vos créneaux » ouvert depuis les Réglages (ticket 020, CA2) : sans bandeau d'étape, retour aux Réglages. */
export const PRO_SETTINGS_SLOTS_PATH = `${PRO_SETTINGS_PATH}/creneaux`;

/** Retour aux Réglages après « Enregistrer » sur P3 : message `proSlots.saved` en haut (ticket 020, CA2). */
export const PRO_SETTINGS_AFTER_SLOTS_PATH = `${PRO_SETTINGS_PATH}?${SAVED_PARAM}=${SLOTS_SAVED_VALUE}`;

/** Écran P11 « Votre compte » (ticket 034), ouvert par sa ligne des Réglages et par le nom en bas du menu. */
export const PRO_ACCOUNT_PATH = `${PRO_SETTINGS_PATH}/compte`;

/** Retour aux Réglages après un changement enregistré sur P11 : message `proAccount.saved` en haut. */
export const PRO_SETTINGS_AFTER_ACCOUNT_PATH = `${PRO_SETTINGS_PATH}?${SAVED_PARAM}=${ACCOUNT_SAVED_VALUE}`;

/** Écran P10 « Thème » (ticket 032-z), ouvert par sa ligne des Réglages. */
export const PRO_THEME_PATH = `${PRO_SETTINGS_PATH}/theme`;

/** Écran P12 « Votre abonnement » (ticket 059-j), ouvert par sa ligne des Réglages et par le bandeau de l'agenda. */
export const PRO_SUBSCRIPTION_PATH = `${PRO_SETTINGS_PATH}/abonnement`;

/** Écran « Notifications » (ticket 024), ouvert par sa ligne des Réglages. */
export const PRO_NOTIFICATIONS_PATH = `${PRO_SETTINGS_PATH}/notifications`;

/**
 * Sous-écran « Connexion par WhatsApp » (ticket 040-c), ouvert par sa ligne des Réglages et par « Changer » de la
 * carte « Pour vous connecter » de P11. Interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` éteint : introuvable.
 */
export const PRO_WHATSAPP_LOGIN_PATH = `${PRO_SETTINGS_PATH}/whatsapp`;

/** Retour aux Réglages après un changement de numéro : message `proSettings.whatsAppLogin.changed` en haut. */
export const PRO_SETTINGS_AFTER_WHATSAPP_PATH = `${PRO_SETTINGS_PATH}?${SAVED_PARAM}=${WHATSAPP_CHANGED_VALUE}`;

/** Réglages après un changement de langue : le titre prend le focus (maquette P9, critère 3). */
export const PRO_SETTINGS_AFTER_LANGUAGE_PATH = `${PRO_SETTINGS_PATH}?${LANGUAGE_CHANGED_PARAM}=${LANGUAGE_CHANGED_VALUE}`;

/** P4 ouvert depuis les Réglages (ticket 020, CA3) : barre « Retour aux réglages » sur téléphone. */
export const PRO_LINK_FROM_SETTINGS_PATH = `${PRO_LINK_PATH}?${FROM_PARAM}=${FROM_SETTINGS_VALUE}`;

/**
 * Écran ouvert après P3 à la première mise en route : l'agenda (ticket 011-b, décision 38). La mise en route compte
 * deux étapes ; le lien de réservation est un outil du compte, ouvert depuis l'agenda.
 */
export const PRO_AFTER_SLOTS_PATH = PRO_HOME_PATH;

/**
 * Règles du numéro pour la mise en route (ticket 040-a) : preuve exigée (interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE`)
 * et codes suspendus par le plafond général (CA7 bis). Lues par `readPhoneProofSettings` (`server/pro-phone-proof.ts`).
 */
export interface PhoneProofSettings {
  isPhoneProofRequired: boolean;
  isPhoneProofPaused: boolean;
}

/** Règles du ticket 009 (interrupteur éteint) : un numéro déclaré suffit. */
export const NO_PHONE_PROOF: PhoneProofSettings = { isPhoneProofRequired: false, isPhoneProofPaused: false };

/**
 * Compte **seulement client** (ticket 027-a, CA4) : ouvert par un code WhatsApp, sans adresse prouvée ni espace
 * professionnel. Interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` **éteint**, il n'entre dans aucune page `/pro/…` : la
 * garde le renvoie à P1, qui lui montre le formulaire (une connexion par e-mail y ouvre un autre compte ; les deux
 * usages restent séparés, fiche 027). Interrupteur **allumé** (ticket 040-b), il est traité comme un professionnel qui
 * commence : il ne voit que P2, qui lui demande son adresse (pages : renvoi sur P2 ; `/api/pro/…` : 403), et rien
 * n'est créé côté professionnel avant le bon code e-mail. La garde lit `isBlockedClientOnlyAccount`
 * (`server/pro-guard.ts`), qui combine cette fonction et l'interrupteur (décision de l'architecte du 2026-12-19,
 * fiche 040-b ; ADR 005).
 *
 * Un compte client ouvert **par e-mail** sur C6 (ticket 027-d) n'est pas « seulement client » au sens de cette
 * fonction : son adresse est prouvée. S'il ouvre `/pro/…`, il est traité comme un professionnel qui commence et
 * mène à P2, exactement comme la même personne qui saisirait cette adresse sur P1 (une adresse = un compte,
 * décision 33 et ADR 005). Il n'y gagne rien : P2 ne crée qu'un profil sur son propre compte. Pas d'écran
 * intermédiaire pour l'instant (question d'usage ouverte à l'architecte et au PO, revue + QA du 027-d).
 */
export function isClientOnlyAccount(account: ProAccount): boolean {
  return !account.hasProvenEmail && account.professional === null;
}

/** Où en est le professionnel connecté (ADR 005, complément 2, point 7). Compte introuvable : rien de fait. */
export function onboardingStepOf(
  account: ProAccount | null,
  settings: PhoneProofSettings = NO_PHONE_PROOF,
): ProOnboardingStep {
  return getProOnboardingStep({
    hasProfessional: account?.professional != null,
    hasProvenEmail: account?.hasProvenEmail ?? false,
    hasProvenPhone: account?.hasProvenPhone ?? false,
    hasDeclaredPhone: account?.professional?.declaredPhoneE164 != null,
    ...settings,
  });
}

/**
 * Page d'arrivée d'une personne connectée (ticket 008, CA4 ; ticket 009, CA6) : P2 tant qu'il manque le profil ou
 * le numéro (compte créé avant le ticket 009, mise en route interrompue), l'agenda ensuite.
 */
export async function professionalHomePath(
  db: DbClient,
  userId: string,
  readSettings: (account: ProAccount | null) => Promise<PhoneProofSettings> = async () => NO_PHONE_PROOF,
): Promise<string> {
  const account = await findProAccountByUserId(db, userId);
  return homePathOf(account, await readSettings(account));
}

/** Même règle, pour un compte déjà lu. */
export function homePathOf(
  account: ProAccount | null,
  settings: PhoneProofSettings = NO_PHONE_PROOF,
): string {
  return onboardingStepOf(account, settings).step === "READY" ? PRO_HOME_PATH : PRO_PROFILE_PATH;
}
