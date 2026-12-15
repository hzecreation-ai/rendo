import { toWesternDigits } from "../text/western-digits";

/**
 * Saisie d'un numéro de téléphone, sans analyse (ticket 009). Ce fichier n'importe **pas** `libphonenumber-js` :
 * il peut servir dans le navigateur (remise en groupes à la sortie du champ). Le vrai contrôle est
 * `parseProMobile`, sur le serveur.
 */

/** Séparateurs acceptés dans la saisie : espaces (toutes), points, tirets (toutes sortes), parenthèses. */
const SEPARATORS = /[\s.\-‐-―−()]/gu;

/**
 * Saisie nettoyée : chiffres arabes orientaux convertis (« ٠٦١٢… » accepté, choix du PO du 2026-12-15),
 * séparateurs retirés, `00` du début remplacé par `+`, et le `0` mis par habitude après `+212` retiré
 * (« +212 06… »). Peut encore contenir des lettres : elles sont refusées ensuite.
 */
export function cleanPhoneInput(raw: string): string {
  const compact = toWesternDigits(raw).replace(SEPARATORS, "");
  const international = compact.startsWith("00") ? `+${compact.slice(2)}` : compact;
  return international.startsWith("+2120") ? `+212${international.slice(5)}` : international;
}

/**
 * Remise en groupes à la sortie du champ (maquette P2, partie 2) : un numéro qui a la forme d'un mobile marocain
 * devient « 6 61 23 45 67 » (sans le +212, affiché devant le champ) ; toute autre saisie est rendue telle quelle,
 * pour que le professionnel voie ce qu'il a tapé. Simple mise en forme : seul le serveur dit si le numéro est
 * accepté.
 */
export function groupMoroccanMobileInput(raw: string): string {
  const match = /^(?:\+212|0)?([67])([0-9]{2})([0-9]{2})([0-9]{2})([0-9]{2})$/.exec(cleanPhoneInput(raw));
  return match ? match.slice(1).join(" ") : raw;
}

/** Numéro pour les journaux : jamais en entier (« +2126••••12 »). */
export function maskPhoneNumber(e164: string): string {
  if (e164.length <= 7) return "••••";
  return `${e164.slice(0, 5)}••••${e164.slice(-2)}`;
}
