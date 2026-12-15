import { cleanPhoneInput } from "./phone-input";

/**
 * Numéro WhatsApp du professionnel (écran P2, ticket 009, CA6 bis et CA6 quater ; ADR 005, complément 2,
 * point 8) : **mobile marocain**, enregistré au format international.
 *
 * Règle de forme (décision de l'architecte du 2026-12-15) : tout numéro marocain à 10 chiffres qui commence par 06
 * ou 07 (`+212` puis 6 ou 7, puis 8 chiffres), comme la contrainte `CHECK` de la base. On ne consulte plus le type
 * « mobile » des métadonnées de `libphonenumber-js`, qui refusent les blocs pas encore attribués et sont en retard
 * sur l'ANRT. La preuve du numéro reste le code WhatsApp (étape 9). Le numéro du client (ticket 015) aura sa propre
 * règle, dans une fonction voisine, qui peut reprendre `cleanPhoneInput`.
 */

/** Longueur au-delà de laquelle la saisie est refusée sans être analysée (le champ en accepte 20). */
export const PRO_MOBILE_INPUT_MAX_LENGTH = 30;

export type ProMobileError = "EMPTY" | "INVALID" | "NOT_MOROCCAN_MOBILE";

export type ProMobileResult = { ok: true; e164: string } | { ok: false; error: ProMobileError };

/** Forme enregistrée (contrainte `CHECK` de la base) : +212, puis 6 ou 7, puis 8 chiffres. */
export const PRO_MOBILE_E164_PATTERN = /^\+212[67][0-9]{8}$/;

const MOROCCO_CALLING_CODE = "+212";

/** Chiffres d'un numéro marocain après +212 (10 avec le 0 du début). */
const MOROCCAN_NATIONAL_NUMBER_LENGTH = 9;

/**
 * Analyse le numéro saisi sur P2. Formes acceptées : `06…`, `07…`, `6…`, `7…`, `+212 6…`, `00212 6…`, avec
 * espaces, points, tirets ou parenthèses, chiffres occidentaux ou arabes orientaux. Erreurs, dans l'ordre de la
 * maquette : vide (`EMPTY`) ; lettres, numéro marocain trop court ou trop long (`INVALID`) ; fixe (05), autre
 * préfixe marocain (01, 08, 09…) ou numéro étranger, quelle que soit sa longueur (`NOT_MOROCCAN_MOBILE`).
 */
export function parseProMobile(input: string): ProMobileResult {
  if (input.trim() === "") return { ok: false, error: "EMPTY" };
  if (input.length > PRO_MOBILE_INPUT_MAX_LENGTH) return { ok: false, error: "INVALID" };
  const cleaned = cleanPhoneInput(input);
  if (!/^\+?[0-9]+$/.test(cleaned)) return { ok: false, error: "INVALID" };

  let nationalDigits: string;
  if (cleaned.startsWith(MOROCCO_CALLING_CODE)) {
    nationalDigits = cleaned.slice(MOROCCO_CALLING_CODE.length);
  } else if (/^212[67][0-9]{8}$/.test(cleaned)) {
    // Indicatif sans « + » ni « 00 » (copie depuis un carnet d'adresses) : décision PO du 2026-12-15 (recette).
    nationalDigits = cleaned.slice(MOROCCO_CALLING_CODE.length - 1);
  } else if (cleaned.startsWith("+")) {
    // Indicatif d'un autre pays (+33, 0033…) : jamais un mobile marocain.
    return { ok: false, error: "NOT_MOROCCAN_MOBILE" };
  } else {
    nationalDigits = cleaned.replace(/^0/, "");
  }
  if (nationalDigits.length !== MOROCCAN_NATIONAL_NUMBER_LENGTH) return { ok: false, error: "INVALID" };

  const e164 = `${MOROCCO_CALLING_CODE}${nationalDigits}`;
  if (!PRO_MOBILE_E164_PATTERN.test(e164)) return { ok: false, error: "NOT_MOROCCAN_MOBILE" };
  return { ok: true, e164 };
}

/**
 * Remise en groupes à la sortie du champ (maquette P2, partie 2 et point 9) : un numéro que le serveur acceptera
 * devient « 6 61 23 45 67 » (sans le +212, affiché devant le champ) ; toute autre saisie est rendue telle quelle,
 * pour que le professionnel voie ce qu'il a tapé. Même règle que `parseProMobile`, utilisable dans le navigateur.
 */
export function groupMoroccanMobileInput(raw: string): string {
  const result = parseProMobile(raw);
  if (!result.ok) return raw;
  const national = result.e164.slice(MOROCCO_CALLING_CODE.length);
  return [
    national.slice(0, 1),
    national.slice(1, 3),
    national.slice(3, 5),
    national.slice(5, 7),
    national.slice(7),
  ].join(" ");
}
