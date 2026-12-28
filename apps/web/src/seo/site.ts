import type { AppLocale } from "@rdv/i18n";

/**
 * Référencement de la page de présentation (ticket 033, CA6 ; ADR 007, « Page de présentation »).
 *
 * Deux réglages, lus dans l'environnement :
 * - `SITE_URL` : adresse publique du site (`https://rendo.ma` en production, ticket 028). À défaut, l'adresse
 *   que Render donne au service (`RENDER_EXTERNAL_URL`, recette), sinon le poste local.
 * - `SEARCH_INDEXING=1` : en production seulement. Sans lui (recette, poste, tests), aucune page ne se
 *   propose aux moteurs de recherche : « noindex » partout, `robots.txt` qui interdit tout, pas de plan du site.
 */
export type SiteEnv = Readonly<Record<string, string | undefined>> & {
  SITE_URL?: string;
  RENDER_EXTERNAL_URL?: string;
  SEARCH_INDEXING?: string;
};

const LOCAL_ORIGIN = "http://localhost:3000";

/**
 * Domaine du produit (décision 28). Écrit dans l'image d'aperçu quand le site n'a pas d'adresse publique réglée ;
 * reconnu par les garde-fous des réglages de recette (ticket 044).
 */
export const PRODUCT_DOMAIN = "rendo.ma";

/** Origine du site (`https://rendo.ma`), sans barre finale. Une valeur illisible est ignorée. */
export function siteOrigin(env: SiteEnv): string {
  for (const candidate of [env.SITE_URL, env.RENDER_EXTERNAL_URL]) {
    if (!candidate) continue;
    try {
      const url = new URL(candidate);
      if (url.protocol === "https:" || url.protocol === "http:") return url.origin;
    } catch {
      // Adresse mal écrite : on essaie la suivante.
    }
  }
  return LOCAL_ORIGIN;
}

/** Les moteurs de recherche ne sont invités qu'en production (la recette reste interdite, ticket 005). */
export function isSearchIndexingEnabled(env: SiteEnv): boolean {
  return env.SEARCH_INDEXING === "1";
}

/** Adresse de la page de présentation dans chaque langue (ADR 007 : une adresse par langue). */
export const LANDING_PATHS: Record<AppLocale, string> = { fr: "/", ar: "/ar" };

/**
 * Adresse de la page publique « Supprimer votre compte » dans chaque langue (ticket 036, CA6), notée dans
 * `docs/deploiement.md` pour la fiche du Play Store (ticket 026). Même règle que la page de présentation.
 */
export const ACCOUNT_DELETION_PATHS: Record<AppLocale, string> = {
  fr: "/suppression-compte",
  ar: "/ar/suppression-compte",
};

/**
 * Adresse de la page publique « Confidentialité » dans chaque langue (ticket 037 ; avis de l'architecte du
 * 2026-12-19, partie 1.5), notée dans `docs/deploiement.md` pour la fiche du Play Store (ticket 026) et l'écran
 * d'autorisation de Google (ticket 028). Même règle que la page « Supprimer votre compte ».
 */
export const PRIVACY_PATHS: Record<AppLocale, string> = {
  fr: "/confidentialite",
  ar: "/ar/confidentialite",
};

/**
 * Adresses jamais proposées aux moteurs (CA6) : espace du professionnel, rendez-vous et visio des clients,
 * « Mes rendez-vous », lien de langue, API, pages d'exemple. `$` = l'adresse exacte (sans cela, `/pro`
 * bloquerait aussi la page d'un professionnel dont le lien commence par « pro »).
 * Les pages des professionnels (`/{slug}`) ne sont pas listées ici : elles portent « noindex » (mise en page
 * du groupe `(app)`), en attendant la décision du PO sur leur indexation (ticket 033, « Décisions »).
 */
export const NEVER_INDEXED_PATHS = [
  "/pro$",
  "/pro/",
  "/rdv/",
  "/visio/",
  "/mes-rendez-vous$",
  "/mes-rendez-vous/",
  "/langue",
  "/api/",
  "/exemples/",
] as const;

/** Contenu de `/robots.txt`. Hors production : tout est interdit. */
export function buildRobotsTxt(env: SiteEnv): string {
  if (!isSearchIndexingEnabled(env)) return "User-agent: *\nDisallow: /\n";
  return [
    "User-agent: *",
    "Allow: /",
    ...NEVER_INDEXED_PATHS.map((path) => `Disallow: ${path}`),
    "",
    `Sitemap: ${siteOrigin(env)}/sitemap.xml`,
    "",
  ].join("\n");
}

/** Pages du plan du site, toujours en ligne : chacune a une adresse par langue, liées entre elles (`hreflang`). */
const SITEMAP_PAGES: readonly Record<AppLocale, string>[] = [LANDING_PATHS, PRIVACY_PATHS];

/**
 * Contenu de `/sitemap.xml` en production : la page de présentation (ticket 033) et la page « Confidentialité »
 * (ticket 037), chacune dans ses deux langues avec ses équivalents (`hreflang`, `x-default` = français). `null`
 * hors production. `extraPages` : pages en ligne seulement selon un réglage (conditions de l'abonnement, ticket 059-p).
 */
export function buildSitemapXml(
  env: SiteEnv,
  extraPages: readonly Readonly<Record<AppLocale, string>>[] = [],
): string | null {
  if (!isSearchIndexingEnabled(env)) return null;
  const origin = siteOrigin(env);
  const urls = [...SITEMAP_PAGES, ...extraPages].flatMap((paths) => {
    const alternates = [
      ...Object.entries(paths).map(
        ([locale, path]) => `    <xhtml:link rel="alternate" hreflang="${locale}" href="${origin}${path}"/>`,
      ),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${origin}${paths.fr}"/>`,
    ];
    return Object.values(paths).map((path) =>
      ["  <url>", `    <loc>${origin}${path}</loc>`, ...alternates, "  </url>"].join("\n"),
    );
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}

/**
 * Langue des balises d'aperçu (Open Graph) : la langue de la page, au Maroc (tickets 033 et 017 ; une seule règle
 * pour tout le site).
 */
export const OPEN_GRAPH_LOCALES: Record<AppLocale, string> = { fr: "fr_MA", ar: "ar_MA" };
