import { formatClientPhone, parseProMobile } from "@rdv/domain";
import {
  type WhatsAppCodeFormState,
  type WhatsAppCodeOptions,
  type WhatsAppCodeRequest,
  type WhatsAppCodeServices,
  runWhatsAppCodeStep,
} from "../auth-code/whatsapp-code-flow";

/**
 * Connexion du professionnel par un code reçu sur WhatsApp, sur P1 (ticket 040-b ; maquette
 * `p1-connexion-whatsapp.md`). Le parcours est celui de C6 (`runWhatsAppCodeStep`, ticket 027-a : mêmes règles, même
 * code, mêmes compteurs communs) ; seuls changent la règle du numéro et la page d'arrivée.
 *
 * Rattachement (CA4) : Better Auth cherche le compte par `User.phoneNumber`, donc par numéro **prouvé** seulement.
 * - numéro prouvé d'un compte avec espace professionnel → ce compte (agenda, ou P2 s'il lui manque l'adresse) ;
 * - numéro prouvé d'un compte sans espace professionnel (compte client) → ce compte, puis P2 ;
 * - numéro inconnu → compte neuf (adresse provisoire en `.invalid`, nom vide, numéro prouvé), puis P2 ;
 * - numéro seulement **déclaré** par un professionnel → traité comme inconnu (compte neuf) ; la déclaration de
 *   l'autre est effacée par le crochet de rattachement (« la preuve l'emporte », `syncClientAccountLinks`).
 */

/** Règle du numéro de P1 : mobile marocain seulement (`parseProMobile`, ticket 009), « +212 » fixe à l'écran. */
export const PRO_PHONE_CODE_OPTIONS: WhatsAppCodeOptions = {
  parsePhone(raw) {
    const parsed = parseProMobile(raw);
    if (parsed.ok) return { ok: true, e164: parsed.e164 };
    return parsed.error === "NOT_MOROCCAN_MOBILE" ? { ok: false, error: "notMoroccanMobile" } : { ok: false };
  },
  formatPhone: formatClientPhone,
};

export interface ProWhatsAppLoginServices extends WhatsAppCodeServices {
  /** Page d'arrivée du compte ouvert (règle commune de P1 : `professionalHomePath`, preuve du numéro comprise). */
  homePathFor(userId: string): Promise<string>;
}

export type ProWhatsAppLoginOutcome =
  { kind: "state"; state: WhatsAppCodeFormState } | { kind: "redirect"; path: string };

/** Décide de l'état suivant du formulaire WhatsApp de P1, ou de la page où aller une fois connecté. */
export async function runProWhatsAppLoginStep(
  previous: WhatsAppCodeFormState,
  request: WhatsAppCodeRequest,
  services: ProWhatsAppLoginServices,
): Promise<ProWhatsAppLoginOutcome> {
  const outcome = await runWhatsAppCodeStep(previous, request, services, PRO_PHONE_CODE_OPTIONS);
  if (outcome.kind === "state") return outcome;
  return { kind: "redirect", path: await services.homePathFor(outcome.userId) };
}
