import { type ProAccount, endSessionsOfDeletingAccount, getDb } from "@rdv/db";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  PRO_HOME_PATH,
  PRO_LOGIN_PATH,
  PRO_PROFILE_PATH,
  type PhoneProofSettings,
  isClientOnlyAccount,
  onboardingStepOf,
} from "../auth/paths";
import { PRO_RETURN_PARAM } from "../auth/pro-return-path";
import { type SessionUser, getSessionUser, requireSessionUser } from "../auth/server";
import { isProWhatsAppLoginVisible } from "./feature-flags";
import { readPhoneProofSettings } from "./pro-phone-proof";
import { proRequestPathOf } from "./pro-request-path";
import { getProAccount } from "./request-professional";

/**
 * Garde commune des pages `/pro/…` (ticket 009, CA6 ; ADR 005, complément 2, point 7). Chaque page l'appelle :
 * une mise en page n'est pas recalculée à chaque navigation, la page si. Sans session : P1. Le compte est lu une
 * seule fois par requête, avec le thème de la mise en page (`getProAccount`).
 */
export interface ProPageContext {
  user: SessionUser;
  account: ProAccount;
  /** Règles du numéro (ticket 040-a : interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE`, plafond général des codes). */
  phoneProof: PhoneProofSettings;
}

/**
 * Compte seulement client tenu hors de l'espace (ticket 027-a, CA4) : seulement tant que la connexion du
 * professionnel par WhatsApp est cachée. Interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé (ticket 040-b, CA4 ; décision
 * 34, « aucune différence » entre l'adresse et le numéro), un compte ouvert par son numéro est traité comme un compte
 * ouvert par son adresse : il va sur P2 (qui lui demande alors son adresse), et les autres pages l'y renvoient tant
 * que la mise en route n'est pas finie.
 */
function isBlockedClientOnlyAccount(account: ProAccount): boolean {
  return isClientOnlyAccount(account) && !isProWhatsAppLoginVisible();
}

async function readContext(): Promise<ProPageContext> {
  const user = await requireSessionUser();
  const account = await getProAccount(user.id);
  // Session d'un compte qui n'existe plus (supprimé entre-temps) : retour à P1.
  if (!account) redirect(PRO_LOGIN_PATH);
  // Ticket 027-a, CA4 : un compte seulement client (code WhatsApp) n'entre dans aucune page du professionnel.
  if (isBlockedClientOnlyAccount(account)) redirect(PRO_LOGIN_PATH);
  // Ticket 036, CA3 : suppression du compte en cours. Ses sessions sont supprimées avec la demande ; une session
  // ouverte au même instant est fermée ici, puis retour à P1 (qui ne renvoie plus dans l'espace).
  if (account.professional?.deletionRequestedAt) {
    await endSessionsOfDeletingAccount(getDb(), user.id);
    redirect(PRO_LOGIN_PATH);
  }
  return { user, account, phoneProof: await readPhoneProofSettings(getDb(), account) };
}

/** Pages de l'espace (agenda, réglages…) : tant que la mise en route n'est pas finie, retour sur P2. */
export async function requireReadyPro(): Promise<
  ProPageContext & { professional: NonNullable<ProAccount["professional"]> }
> {
  const context = await readContext();
  const { professional } = context.account;
  const onboarding = onboardingStepOf(context.account, context.phoneProof);
  if (onboarding.step !== "READY" || !professional) {
    // Ticket 040-a, CA5 : numéro seulement déclaré à prouver une fois, puis retour à la page demandée.
    const returnPath =
      onboarding.step === "PROFILE" && onboarding.missing.includes("PHONE_PROOF")
        ? proRequestPathOf(await headers())
        : null;
    redirect(
      returnPath
        ? `${PRO_PROFILE_PATH}?${PRO_RETURN_PARAM}=${encodeURIComponent(returnPath)}`
        : PRO_PROFILE_PATH,
    );
  }
  return { ...context, professional };
}

/**
 * Écran P2 : un professionnel dont le profil est complet (nom et numéro) va directement à l'agenda, sauf s'il
 * revient de P3 par « Retour » (`isBackFromSlots`, ticket 010) pour corriger son profil pendant la mise en route.
 */
export async function requireProfileStep(
  { isBackFromSlots }: { isBackFromSlots: boolean } = { isBackFromSlots: false },
): Promise<ProPageContext> {
  const context = await readContext();
  if (onboardingStepOf(context.account, context.phoneProof).step === "READY" && !isBackFromSlots) {
    redirect(PRO_HOME_PATH);
  }
  return context;
}

/** Résultat de la garde des routes de l'espace : le professionnel prêt, ou le code de refus. */
export type ProApiAccess =
  | { isAllowed: true; professional: NonNullable<ProAccount["professional"]> }
  | { isAllowed: false; status: 401 | 403 };

/**
 * Garde des routes de l'espace du professionnel (ADR 008, point 5) : la même règle que `requireReadyPro`, mais
 * elle **rend** un refus au lieu de rediriger. 401 : pas de session (ou compte supprimé) ; 403 : mise en route
 * pas finie. Le navigateur recharge alors la page, dont la garde fait le renvoi.
 */
export async function readReadyProForApi(): Promise<ProApiAccess> {
  const user = await getSessionUser();
  if (!user) return { isAllowed: false, status: 401 };
  const account = await getProAccount(user.id);
  if (!account || account.professional?.deletionRequestedAt || isBlockedClientOnlyAccount(account)) {
    return { isAllowed: false, status: 401 };
  }
  const { professional } = account;
  const phoneProof = await readPhoneProofSettings(getDb(), account);
  if (onboardingStepOf(account, phoneProof).step !== "READY" || !professional) {
    return { isAllowed: false, status: 403 };
  }
  return { isAllowed: true, professional };
}
