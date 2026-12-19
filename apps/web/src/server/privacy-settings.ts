import { readContactEmail } from "./contact-email";

type Environment = Readonly<Record<string, string | undefined>>;

/**
 * Réglages de la page « Confidentialité » (ticket 037 ; avis de l'architecte du 2026-12-19, partie 1.1). Trois
 * valeurs publiques mais **jamais écrites dans le dépôt** (dépôt public ; décisions du porteur du 2026-12-18 et 53) :
 * saisies par le porteur chez l'hébergeur ; en local et dans les tests, des valeurs fictives. **Aucune valeur par
 * défaut dans le code** : une valeur absente ou invalide donne `null`, et la page omet la ligne qui la contient.
 *
 * Lus à chaque requête, comme `readContactEmail` (réutilisée telle quelle pour `CONTACT_EMAIL`).
 */
export type PrivacySettings = {
  /** `PRIVACY_CONTROLLER_NAME` : nom du responsable (la structure du porteur, décision 53). */
  controllerName: string | null;
  /** `CONTACT_EMAIL` : adresse de contact, la même que sur `/suppression-compte`. */
  contactEmail: string | null;
  /** `CNDP_RECEIPT` : numéro du récépissé de la CNDP, facultatif tant que la formalité n'est pas faite. */
  cndpReceipt: string | null;
};

const CONTROLLER_NAME_MIN_LENGTH = 2;
const CONTROLLER_NAME_MAX_LENGTH = 120;

/**
 * Vrai si le texte contient un caractère de contrôle (C0, DEL, C1), refusé dans le nom du responsable. Tabulation et
 * retour à la ligne comptent comme des espaces (réduits ensuite à un seul).
 */
function hasControlCharacter(value: string): boolean {
  for (const character of value) {
    if (character === "\t" || character === "\n" || character === "\r") continue;
    const code = character.codePointAt(0) ?? 0;
    if (code <= 0x1f || (code >= 0x7f && code <= 0x9f)) return true;
  }
  return false;
}

/** 1 à 40 caractères : lettres latines, chiffres, espace, `/`, `.`, `-` ; commence par une lettre ou un chiffre. */
const CNDP_RECEIPT_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 /.-]{0,39}$/;

/** Nom du responsable : espaces du bord retirés, espaces multiples réduits à un ; 2 à 120 caractères. */
export function readPrivacyControllerName(environment: Environment = process.env): string | null {
  const raw = environment.PRIVACY_CONTROLLER_NAME ?? "";
  if (hasControlCharacter(raw)) return null;
  const value = raw.replace(/\s+/g, " ").trim();
  const length = [...value].length;
  if (length < CONTROLLER_NAME_MIN_LENGTH || length > CONTROLLER_NAME_MAX_LENGTH) return null;
  return value;
}

let hasWarnedAboutCndpReceipt = false;

/**
 * Numéro du récépissé de la CNDP. Vide : `null` sans bruit (la formalité n'est pas encore faite). Rempli mais
 * invalide : `null` et **un** avertissement au journal, avec le nom du réglage seulement (jamais sa valeur).
 */
export function readCndpReceipt(
  environment: Environment = process.env,
  warn: (message: string) => void = console.warn,
): string | null {
  const value = (environment.CNDP_RECEIPT ?? "").trim();
  if (value === "") return null;
  if (CNDP_RECEIPT_PATTERN.test(value)) return value;
  if (!hasWarnedAboutCndpReceipt) {
    hasWarnedAboutCndpReceipt = true;
    warn("Réglage CNDP_RECEIPT invalide : la ligne du récépissé n'est pas affichée.");
  }
  return null;
}

/** Les trois réglages de la page, lus et validés. */
export function readPrivacySettings(environment: Environment = process.env): PrivacySettings {
  return {
    controllerName: readPrivacyControllerName(environment),
    contactEmail: readContactEmail(environment),
    cndpReceipt: readCndpReceipt(environment),
  };
}

/**
 * Garde de production (avis de l'architecte, partie 1.1), appelée par `next.config.ts`, donc à la fabrication **et**
 * au démarrage du site. En production (`SEARCH_INDEXING=1`, seul marqueur du projet), un nom du responsable ou une
 * adresse de contact absent ou invalide rendrait les pages « Confidentialité » et « Supprimer votre compte »
 * fausses : on renvoie un message d'erreur clair, et la mise en ligne échoue (chez Render, l'ancienne version reste
 * en ligne). Ailleurs (poste, tests, recette) : aucune erreur, les lignes sont omises.
 *
 * Renvoie la liste des messages (vide si tout va bien). Le message cite le nom du réglage, jamais une valeur.
 */
export function findMissingProductionPrivacySettings(environment: Environment = process.env): string[] {
  if (environment.SEARCH_INDEXING !== "1") return [];
  const problems: string[] = [];
  if (readPrivacyControllerName(environment) === null) {
    problems.push(
      "Réglage PRIVACY_CONTROLLER_NAME manquant ou invalide : la page Confidentialité serait fausse.",
    );
  }
  if (readContactEmail(environment) === null) {
    problems.push(
      "Réglage CONTACT_EMAIL manquant ou invalide : les pages Confidentialité et Supprimer votre compte seraient fausses.",
    );
  }
  return problems;
}

/** Lève une erreur claire si la garde de production trouve un problème (voir `findMissingProductionPrivacySettings`). */
export function assertProductionPrivacySettings(environment: Environment = process.env): void {
  const problems = findMissingProductionPrivacySettings(environment);
  if (problems.length > 0) throw new Error(problems.join("\n"));
}
