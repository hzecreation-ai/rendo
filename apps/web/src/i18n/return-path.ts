/**
 * Adresse de retour après un changement de langue. Seule une adresse de notre propre site est acceptée
 * (un chemin qui commence par une seule barre) : sinon le lien de langue pourrait renvoyer vers un autre site.
 */
export function safeReturnPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/")) return "/";
  // `//exemple.com` et `/\exemple.com` sont compris par les navigateurs comme un autre site.
  if (value.startsWith("//") || value.startsWith("/\\")) return "/";
  // Caractères de contrôle (retour à la ligne, tabulation…) et caractères non ASCII : refusés. Un navigateur
  // envoie toujours une adresse encodée (`%D9%86`) ; un caractère brut ne vient que d'un lien fabriqué et ferait
  // échouer l'en-tête `Location` (erreur 500).
  if ([...value].some((character) => character.charCodeAt(0) < 0x20 || character.charCodeAt(0) > 0x7e)) {
    return "/";
  }
  return value;
}
