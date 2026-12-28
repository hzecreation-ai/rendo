import { cleanPhoneInput, normalizeSearchText } from "@rdv/domain";

/**
 * Recherche de la liste de l'administration (ticket 059-k, CA3 ; US-A2), faite dans le navigateur sur la liste chargée :
 * rien dans l'adresse de la page, donc rien dans les journaux de l'hébergeur.
 */
export interface SearchableProfessional {
  name: string;
  email: string;
  phoneE164: string | null;
}

/** Une partie du nom, de l'e-mail ou du numéro suffit. Recherche vide : tout le monde. */
export function matchesProfessionalSearch(professional: SearchableProfessional, typed: string): boolean {
  const text = normalizeSearchText(typed);
  if (text === "") return true;
  if (normalizeSearchText(professional.name).includes(text)) return true;
  if (professional.email.toLowerCase().includes(text)) return true;
  return professional.phoneE164 !== null && matchesPhone(professional.phoneE164, typed);
}

/**
 * Même nettoyage que le numéro de P2 (`parseProMobile`), mais une partie suffit : « 06 12 » et « +212 6 12 » cherchent
 * le début du numéro, « 45 67 » n'importe quel morceau.
 */
function matchesPhone(phoneE164: string, typed: string): boolean {
  const cleaned = cleanPhoneInput(typed);
  if (!/^\+?\d+$/.test(cleaned)) return false;
  if (cleaned.startsWith("+")) return phoneE164.startsWith(cleaned);
  if (phoneE164.includes(cleaned)) return true;
  return cleaned.startsWith("0") && phoneE164.startsWith(`+212${cleaned.slice(1)}`);
}
