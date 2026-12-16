import { toWesternDigits } from "../text/western-digits";

/**
 * Saisie d'un numéro de téléphone, sans analyse (ticket 009) : nettoyage et masque des journaux. Le contrôle est `parseProMobile`, refait sur le serveur.
 */

/**
 * Caractères invisibles retirés (BUG-003) : un numéro copié depuis WhatsApp ou les contacts d'un téléphone réglé en
 * arabe en porte souvent. Marques de direction (U+200E LRM, U+200F RLM, U+061C ALM), plongements et forçages
 * (U+202A à U+202E), isolats (U+2066 à U+2069), espaces et liants sans chasse (U+200B à U+200D, U+2060, U+FEFF).
 * Les espaces insécables (U+00A0, U+202F…) sont déjà des espaces pour `\s`.
 */
const INVISIBLE_MARKS = /[\u061C\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/gu;

/** Séparateurs acceptés dans la saisie : espaces (toutes), points, tirets (toutes sortes), parenthèses. */
const SEPARATORS = /[\s.\-‐-―−()]/gu;

/**
 * Saisie nettoyée : chiffres arabes orientaux convertis (« ٠٦١٢… » accepté, choix du PO du 2026-12-15),
 * séparateurs retirés, `00` du début remplacé par `+`, et le `0` mis par habitude après `+212` retiré
 * (« +212 06… »). Peut encore contenir des lettres : elles sont refusées ensuite.
 */
export function cleanPhoneInput(raw: string): string {
  const compact = toWesternDigits(raw).replace(INVISIBLE_MARKS, "").replace(SEPARATORS, "");
  const international = compact.startsWith("00") ? `+${compact.slice(2)}` : compact;
  return international.startsWith("+2120") ? `+212${international.slice(5)}` : international;
}

/** Numéro pour les journaux : jamais en entier (« +2126••••12 »). */
export function maskPhoneNumber(e164: string): string {
  if (e164.length <= 7) return "••••";
  return `${e164.slice(0, 5)}••••${e164.slice(-2)}`;
}
