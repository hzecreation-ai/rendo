import { parsePhoneNumberFromString } from "libphonenumber-js/max";
import { cleanPhoneInput } from "../professional/phone-input";
import { parseProMobile } from "../professional/pro-mobile";
import { CLIENT_PHONE_INPUT_MAX_LENGTH } from "./client-details";

/**
 * Numéro WhatsApp du client sur C2 (ticket 015, CA1 quater). À part du nom : seul le serveur l'analyse ; les
 * métadonnées de `libphonenumber-js` ne partent jamais vers le navigateur.
 */

export type ClientPhoneResult = { ok: true; e164: string } | { ok: false };

const MOROCCO_CALLING_CODE = "+212";

/**
 * Numéro WhatsApp du client, rendu au format international (E.164), ou refusé (un seul message, `invalidPhone`) :
 * - **numéro marocain** (`+212`, `00212`, ou `06…`/`07…` tapé après avoir effacé « +212 ») : même règle de forme que
 *   le numéro du professionnel (`parseProMobile`, S-028) ; « +212 0612… » et les chiffres arabes orientaux sont
 *   acceptés ; fixes (05…) et autres préfixes refusés (les rappels partent sur WhatsApp) ;
 * - **numéro étranger** (« + » suivi d'un autre indicatif) : accepté si `libphonenumber-js` le juge valide pour son
 *   pays, sans contrôle du type mobile (beaucoup de pays ne distinguent pas mobile et fixe).
 * Jamais refusé parce qu'un compte ou une autre fiche porte déjà ce numéro (décision 34).
 */
export function parseClientPhone(input: string): ClientPhoneResult {
  if (input.length > CLIENT_PHONE_INPUT_MAX_LENGTH) return { ok: false };
  const cleaned = cleanPhoneInput(input);
  if (!/^\+?[0-9]+$/.test(cleaned)) return { ok: false };
  if (cleaned.startsWith("+") && !cleaned.startsWith(MOROCCO_CALLING_CODE)) {
    const phone = parsePhoneNumberFromString(cleaned);
    return phone?.isValid() ? { ok: true, e164: phone.number } : { ok: false };
  }
  const moroccan = parseProMobile(cleaned);
  return moroccan.ok ? { ok: true, e164: moroccan.e164 } : { ok: false };
}

/**
 * Numéro enregistré, tel qu'il est redit au client sur C3 (CA7 bis) : groupé par des espaces, au format
 * international. « +212 6 12 34 56 78 » pour un numéro marocain (écrit ici, pour tous les blocs 06 et 07) ; format
 * international de `libphonenumber-js` pour les autres (« +33 6 45 12 98 70 », « +1 514 555 0199 »).
 */
export function formatClientPhone(e164: string): string {
  const moroccan = /^\+212([67])(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(e164);
  if (moroccan) return [MOROCCO_CALLING_CODE, ...moroccan.slice(1)].join(" ");
  return parsePhoneNumberFromString(e164)?.formatInternational() ?? e164;
}

/**
 * Numéro marocain (indicatif +212) ? Les autres comptent dans le plafond des codes vers l'étranger (ticket 027-a,
 * CA5) : un code y coûte plus cher.
 */
export function isMoroccanE164(e164: string): boolean {
  return e164.startsWith(MOROCCO_CALLING_CODE);
}
