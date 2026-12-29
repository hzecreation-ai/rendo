/**
 * Lien de réservation d'un professionnel (`/{slug}`, ticket 009, CA4).
 *
 * - Forme : lettres latines minuscules, chiffres et tirets, sans tiret au début, à la fin ni en double. Sert dès le
 *   ticket 032-b à refuser, sans interroger la base, une adresse qui ne peut pas être un lien (`/favicon.ico`…).
 * - Mots réservés : **seule liste du projet** (architecture, partie 7.0, renvoie ici). Un test de `apps/web`
 *   vérifie que chaque dossier de premier niveau du site y figure.
 * - Création : tirée du nom affiché (accents retirés) ; un nom sans lettre latine reçoit un lien court tiré au
 *   hasard ; en cas de collision, suffixe `-2`, `-3`…
 */
export const SLUG_MAX_LENGTH = 100;

/** Longueur maximale d'un lien tiré du nom (le reste du nom est coupé, à la fin d'un mot si possible). */
export const SLUG_FROM_NAME_MAX_LENGTH = 40;

/** Longueur d'un lien court tiré au hasard (nom écrit en arabe, ou fait seulement d'emoji). */
export const GENERATED_SLUG_LENGTH = 8;

/** Dernier suffixe essayé (`-2` … `-20`) avant de passer à un lien tiré au hasard. */
export const SLUG_MAX_SUFFIX = 20;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isWellFormedSlug(value: string): boolean {
  return value.length <= SLUG_MAX_LENGTH && SLUG_PATTERN.test(value);
}

/**
 * Mots refusés comme lien de professionnel : adresses du site (`/pro`, `/rdv`, `/visio`, `/connexion`…), langues,
 * pages communes et fichiers techniques. Les noms avec un point ou un tiret bas (`robots.txt`, `sitemap.xml`,
 * `favicon.ico`, `_next`) sont de toute façon refusés par la forme ; ils sont gardés ici pour que la liste se lise
 * en entier (décision du chef de projet du 2026-12-15, ticket 009).
 */
export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  // Langues
  "ar",
  "fr",
  "en",
  // Espaces et pages du site (architecture, parties 7.0 à 7.2)
  "pro",
  "connexion",
  "rdv",
  "visio",
  "api",
  "mes-rendez-vous",
  // Page « Votre compte est supprimé » du client (ticket 027-c)
  "compte-supprime",
  "confidentialite",
  "suppression-compte",
  // Conditions de l'abonnement (ticket 059-p)
  "conditions",
  "langue",
  "exemples",
  "hors-ligne",
  "aide",
  "admin",
  "rendo",
  "www",
  // Fichiers et dossiers techniques (Next.js, robots, appli installable)
  "_next",
  "robots.txt",
  "sitemap.xml",
  "favicon.ico",
  "manifest.webmanifest",
  "sw.js",
  "icon",
  "static",
  "public",
  "assets",
]);

/** Débuts réservés : images d'aperçu et icônes produites par Next.js (`opengraph-image-…`, `icon-…`). */
export const RESERVED_SLUG_PREFIXES: readonly string[] = [
  "opengraph-image",
  "twitter-image",
  "apple-icon",
  "icon-",
];

/** Vrai si ce lien est refusé (mot réservé, ou début réservé). */
export function isReservedSlug(value: string): boolean {
  const slug = value.toLowerCase();
  return RESERVED_SLUGS.has(slug) || RESERVED_SLUG_PREFIXES.some((prefix) => slug.startsWith(prefix));
}

/** Lettres latines qui ne se décomposent pas en « lettre + accent ». */
const LATIN_LETTERS_WITHOUT_ACCENT: Record<string, string> = {
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ø: "o",
  đ: "d",
  ð: "d",
  ł: "l",
  þ: "th",
  ı: "i",
};

/**
 * Début de lien tiré du nom affiché : accents retirés (« Nadïa Tazi » → `nadia-tazi`), tout ce qui n'est ni lettre
 * latine ni chiffre devient un tiret, longueur bornée. Chaîne vide si le nom n'a aucune lettre latine ni chiffre
 * (nom écrit en arabe, emoji) : un lien court est alors tiré au hasard.
 */
export function slugBaseFromName(displayName: string): string {
  const latin = displayName
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[ßæœøđðłþı]/g, (letter) => LATIN_LETTERS_WITHOUT_ACCENT[letter] ?? "");
  const dashed = latin.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (dashed.length <= SLUG_FROM_NAME_MAX_LENGTH) return dashed;
  const cut = dashed.slice(0, SLUG_FROM_NAME_MAX_LENGTH + 1);
  const lastDash = cut.lastIndexOf("-");
  // Coupé à la fin d'un mot s'il en reste assez ; sinon au milieu du mot.
  const kept = lastDash >= SLUG_FROM_NAME_MAX_LENGTH / 2 ? cut.slice(0, lastDash) : cut.slice(0, -1);
  return kept.replace(/-+$/g, "");
}

/**
 * Lettres d'un lien tiré au hasard : sans `0`/`o`, `1`/`l`/`i`, faciles à recopier si le lien est dicté. Toujours
 * une lettre en tête, pour que le lien ne ressemble pas à un numéro.
 */
const GENERATED_SLUG_LETTERS = "abcdefghjkmnpqrstuvwxyz";
const GENERATED_SLUG_ALPHABET = `${GENERATED_SLUG_LETTERS}23456789`;

/**
 * Lien court tiré au hasard. `randomIndex(n)` renvoie un entier de 0 à n − 1 (le hasard vient de l'appelant :
 * `crypto.randomInt` sur le serveur ; une suite fixe dans les tests).
 */
export function generateShortSlug(randomIndex: (size: number) => number): string {
  let slug = GENERATED_SLUG_LETTERS[randomIndex(GENERATED_SLUG_LETTERS.length)] ?? "a";
  while (slug.length < GENERATED_SLUG_LENGTH) {
    slug += GENERATED_SLUG_ALPHABET[randomIndex(GENERATED_SLUG_ALPHABET.length)] ?? "a";
  }
  return slug;
}

/** Candidats dans l'ordre : le début lui-même, puis `-2`, `-3`… `-20`. Rien si le début est vide. */
export function slugCandidates(base: string): string[] {
  if (base === "") return [];
  const candidates = [base];
  for (let suffix = 2; suffix <= SLUG_MAX_SUFFIX; suffix += 1) candidates.push(`${base}-${suffix}`);
  return candidates;
}

/** Vrai si ce lien peut être donné à un professionnel (bien formé et non réservé ; la base dit s'il est libre). */
export function isAssignableSlug(value: string): boolean {
  return isWellFormedSlug(value) && !isReservedSlug(value);
}

/**
 * Premier lien libre tiré de ce nom : bien formé, non réservé, absent de `taken` (liens déjà pris qui commencent
 * par le début tiré du nom). `null` si aucun ne convient : l'appelant tire alors un lien court au hasard.
 */
export function pickFreeSlug(displayName: string, taken: ReadonlySet<string>): string | null {
  for (const candidate of slugCandidates(slugBaseFromName(displayName))) {
    if (isAssignableSlug(candidate) && !taken.has(candidate)) return candidate;
  }
  return null;
}

/**
 * Pendant la mise en route, ce nouveau nom demande-t-il un autre lien (ticket 060) ? Non s'il donne le même début de
 * lien (accent, majuscule), pour garder un suffixe ou un lien tiré au hasard ; non s'il n'a aucune lettre latine.
 */
export function needsNewSlug(currentName: string, newName: string): boolean {
  const newBase = slugBaseFromName(newName);
  return newBase !== "" && newBase !== slugBaseFromName(currentName);
}
