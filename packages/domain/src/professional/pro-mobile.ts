import { parsePhoneNumberFromString } from "libphonenumber-js/max";
import { cleanPhoneInput } from "./phone-input";

/**
 * Numéro WhatsApp du professionnel (écran P2, ticket 009, CA6 bis et CA6 quater ; ADR 005, complément 2,
 * point 8) : **mobile marocain seulement** (S-028, décision 35), enregistré au format international.
 *
 * La liste des préfixes mobiles n'est pas écrite à la main : elle vient des métadonnées complètes de
 * `libphonenumber-js` (`/max` ; avec les métadonnées par défaut, `getType()` renvoie le plus souvent `undefined`).
 * Ces métadonnées pèsent environ 145 Ko : cette fonction ne sert **que sur le serveur** (action de P2), jamais
 * dans le navigateur (vérifié par un test de `apps/web` sur le site construit). Le numéro du client (ticket 015)
 * aura sa propre règle, dans une fonction voisine, qui peut reprendre `cleanPhoneInput`.
 */

/** Longueur au-delà de laquelle la saisie est refusée sans être analysée (le champ en accepte 20). */
export const PRO_MOBILE_INPUT_MAX_LENGTH = 30;

export type ProMobileError = "EMPTY" | "INVALID" | "NOT_MOROCCAN_MOBILE";

export type ProMobileResult = { ok: true; e164: string } | { ok: false; error: ProMobileError };

/** Forme enregistrée (contrainte `CHECK` de la base) : +212, puis 6 ou 7, puis 8 chiffres. */
export const PRO_MOBILE_E164_PATTERN = /^\+212[67][0-9]{8}$/;

/** Chiffres d'un numéro marocain après +212 (plan de numérotation de l'ANRT, S-028). */
const MOROCCAN_NATIONAL_NUMBER_LENGTH = 9;

/**
 * Analyse le numéro saisi sur P2. Formes acceptées : `06…`, `07…`, `6…`, `7…`, `+212 6…`, `00212 6…`, avec
 * espaces, points, tirets ou parenthèses, chiffres occidentaux ou arabes orientaux. Erreurs, dans l'ordre de la
 * maquette : vide (`EMPTY`) ; lettres, trop court ou trop long (`INVALID`) ; fixe, numéro étranger ou numéro
 * marocain qui n'est pas un mobile (`NOT_MOROCCAN_MOBILE`).
 */
export function parseProMobile(input: string): ProMobileResult {
  if (input.trim() === "") return { ok: false, error: "EMPTY" };
  if (input.length > PRO_MOBILE_INPUT_MAX_LENGTH) return { ok: false, error: "INVALID" };
  const cleaned = cleanPhoneInput(input);
  if (!/^\+?[0-9]+$/.test(cleaned)) return { ok: false, error: "INVALID" };
  // Un numéro marocain compte 9 chiffres après +212 (10 avec le 0) : moins ou plus, il est incomplet ou en trop
  // (« 0612 345 67 »), même si la bibliothèque le juge « possible ».
  const nationalDigits = cleaned.startsWith("+212")
    ? cleaned.slice(4)
    : cleaned.startsWith("+")
      ? null
      : cleaned.replace(/^0/, "");
  if (nationalDigits !== null && nationalDigits.length !== MOROCCAN_NATIONAL_NUMBER_LENGTH) {
    return { ok: false, error: "INVALID" };
  }

  const phone = parsePhoneNumberFromString(cleaned, "MA");
  if (!phone || !phone.isPossible()) return { ok: false, error: "INVALID" };
  if (phone.countryCallingCode !== "212") return { ok: false, error: "NOT_MOROCCAN_MOBILE" };
  if (!phone.isValid() || phone.getType() !== "MOBILE") return { ok: false, error: "NOT_MOROCCAN_MOBILE" };
  // Garde-fou : la base n'accepte que cette forme (contrainte `CHECK`).
  if (!PRO_MOBILE_E164_PATTERN.test(phone.number)) return { ok: false, error: "NOT_MOROCCAN_MOBILE" };
  return { ok: true, e164: phone.number };
}
