import { checkEmailAddress, normalizeEmailAddress } from "@rdv/domain";

type Environment = Readonly<Record<string, string | undefined>>;

/**
 * Adresse de contact du produit (`CONTACT_EMAIL`), écrite sur la page publique `/suppression-compte` (ticket 036) et,
 * au ticket 037, sur la page « Confidentialité ». **Jamais écrite dans le dépôt** (dépôt public ; décision du porteur
 * du 2026-12-18) : c'est un réglage du site, saisi par le porteur chez l'hébergeur ; en local et dans les tests, une
 * adresse fictive (`contact@example.invalid`).
 *
 * Lue à chaque requête (comme les interrupteurs de `feature-flags.ts`). Absente ou mal écrite : `null`, et la page
 * n'affiche pas la phrase qui la contient (elle ne doit pas être publiée ainsi).
 */
export function readContactEmail(environment: Environment = process.env): string | null {
  const value = environment.CONTACT_EMAIL?.trim() ?? "";
  if (checkEmailAddress(value) !== "VALID") return null;
  return normalizeEmailAddress(value);
}
