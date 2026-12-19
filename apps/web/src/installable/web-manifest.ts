import { MESSAGES } from "@rdv/i18n";
import type { Metadata } from "next";
import { createTranslator } from "next-intl";
import { BROWSER_BAR_COLORS } from "../styles/themes/theme-sets";

/**
 * Manifeste du site installable (ticket 023 ; ADR 009 ; avis de l'architecte du 2026-12-19, partie 2.1) : ce que le
 * téléphone ou l'ordinateur montre quand le site est ajouté à l'écran d'accueil (nom, icônes, couleurs, page de
 * départ).
 *
 * Servi par un gestionnaire de route (`app/manifest.webmanifest/route.ts`) et **non** par la convention
 * `app/manifest.ts` de Next.js, qui le relierait à toutes les pages : il n'est relié qu'à la page de présentation
 * (`/`, `/ar`), à P1 et aux pages `/pro/…` (`INSTALLABLE_APP_METADATA`), jamais aux pages des clients ni aux pages
 * communes : Chrome ne propose donc pas d'installer la page de réservation d'un client.
 *
 * Un seul manifeste, en français (décision du PO du 2026-12-19) : le nom « Rendo » est le même dans les deux langues.
 * Pas de `shortcuts`, pas de `related_applications` ni de `prefer_related_applications` (ce dernier empêcherait
 * l'installation).
 */

export const WEB_MANIFEST_PATH = "/manifest.webmanifest";

/** Identifiant et adresse de départ : l'agenda du professionnel (sans session, il renvoie à P1). */
export const INSTALLED_APP_START_PATH = "/pro";

/** Dossier des icônes du manifeste (`public/icons/`, produites par `scripts/build-icons.mjs`). */
export const INSTALL_ICONS_PATH = "/icons";

/**
 * Icônes du manifeste : la même liste que `INSTALL_ICONS` de `scripts/build-icons.mjs` (vérifié par
 * `web-manifest.test.ts` ; le script, lancé seul par Node, n'est pas importé par le site). 192 et 512 « any »,
 * 512 « maskable » et 512 « monochrome » chacune dans son propre fichier (jamais `"any maskable"`).
 */
export const INSTALL_ICONS = [
  { file: "rendo-192.png", size: 192, purpose: "any" },
  { file: "rendo-512.png", size: 512, purpose: "any" },
  { file: "rendo-maskable-512.png", size: 512, purpose: "maskable" },
  { file: "rendo-monochrome-512.png", size: 512, purpose: "monochrome" },
] as const;

export interface WebManifestIcon {
  src: string;
  sizes: string;
  type: "image/png";
  purpose: "any" | "maskable" | "monochrome";
}

export interface WebManifest {
  id: string;
  name: string;
  short_name: string;
  description: string;
  lang: string;
  dir: "ltr";
  start_url: string;
  scope: string;
  display: "standalone";
  theme_color: string;
  background_color: string;
  icons: WebManifestIcon[];
}

export function buildWebManifest(): WebManifest {
  const t = createTranslator({ locale: "fr", messages: MESSAGES.fr, namespace: "manifest" });
  // Crème de l'identité du produit : barre du téléphone et fond au démarrage (chaque page donne ensuite la sienne).
  const productColor = BROWSER_BAR_COLORS.brand;
  return {
    id: INSTALLED_APP_START_PATH,
    name: t("name"),
    short_name: t("shortName"),
    description: t("description"),
    lang: "fr",
    dir: "ltr",
    start_url: INSTALLED_APP_START_PATH,
    scope: "/",
    // `standalone` : sans barre d'adresse, mais la barre du téléphone (heure, batterie) reste.
    display: "standalone",
    theme_color: productColor,
    background_color: productColor,
    icons: INSTALL_ICONS.map(({ file, size, purpose }) => ({
      src: `${INSTALL_ICONS_PATH}/${file}`,
      sizes: `${size}x${size}`,
      type: "image/png",
      purpose,
    })),
  };
}

/**
 * Métadonnées des pages d'où l'on peut installer le site (`/`, `/ar`, P1, pages `/pro/…`) : lien vers le manifeste,
 * et sur iPhone, ouverture sans barre d'adresse avec le nom « Rendo » sous l'icône.
 */
export const INSTALLABLE_APP_METADATA = {
  manifest: WEB_MANIFEST_PATH,
  appleWebApp: { capable: true, title: MESSAGES.fr.manifest.shortName },
} satisfies Metadata;
