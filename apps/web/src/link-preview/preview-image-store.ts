import { initialsOf } from "@rdv/domain";
import { type AppLocale, isLocale } from "@rdv/i18n";
import { type SiteEnv, siteOrigin } from "../seo/site";
import { professionalThemeSet } from "../styles/themes/theme-sets";
import type { ProfessionalThemeSet } from "../styles/themes/preview-image-colors";
import { createFilePreviewFontSource, type PreviewFontSource } from "./preview-fonts";
import {
  type ProfessionalPreviewDrawing,
  renderGenericPreviewPng,
  renderProfessionalPreviewPng,
} from "./preview-image";
import { previewImageVersion } from "./preview-version";

/** Domaine du produit, écrit dans l'image quand le site n'a pas d'adresse publique réglée (poste, construction). */
export const PRODUCT_DOMAIN = "rendo.ma";

/** Adresse écrite en bas de l'image : le domaine réglé du site (`SITE_URL`, sinon celui de Render), sinon rendo.ma. */
export function previewSiteHost(env: SiteEnv): string {
  return env.SITE_URL || env.RENDER_EXTERNAL_URL ? new URL(siteOrigin(env)).host : PRODUCT_DOMAIN;
}

/** Ce que l'aperçu sait du professionnel : rien de ses clients, de ses créneaux ni de son numéro (CA4). */
export interface PreviewProfessional {
  id: string;
  slug: string;
  displayName: string;
  theme: string;
  locale: string;
}

/** Langue du professionnel (`fr` si la valeur est illisible). */
export function professionalLocale(professional: Pick<PreviewProfessional, "locale">): AppLocale {
  return isLocale(professional.locale) ? professional.locale : "fr";
}

/** Version de l'adresse de l'image de ce professionnel. */
export function professionalPreviewVersion(professional: PreviewProfessional): string {
  return previewImageVersion({
    displayName: professional.displayName,
    theme: professional.theme,
    locale: professionalLocale(professional),
  });
}

/** Dessin de l'image d'un professionnel : son thème, ses initiales (même fonction que la pastille de C1, CA2 ter). */
export function professionalPreviewDrawing(
  professional: PreviewProfessional,
  siteHost: string,
): ProfessionalPreviewDrawing {
  return {
    themeSet: professionalThemeSet(professional.theme) as ProfessionalThemeSet,
    initials: initialsOf(professional.displayName),
    isRightToLeft: professionalLocale(professional) === "ar",
    siteHost,
  };
}

export interface PreviewImage {
  png: Uint8Array;
  /** Vrai si l'image du professionnel n'a pas pu être dessinée : l'image générique la remplace. */
  isFallback: boolean;
}

export interface PreviewImageStoreOptions {
  siteHost: string;
  fontSource: PreviewFontSource;
  /** Nombre d'images gardées en mémoire (les plus récentes). */
  maxEntries?: number;
  renderProfessional?: typeof renderProfessionalPreviewPng;
  renderGeneric?: typeof renderGenericPreviewPng;
  /** Journal des échecs : identifiant du professionnel, jamais son nom (CA2 sexies). */
  logFailure?: (details: { professionalId: string; error: string }) => void;
}

export interface PreviewImageStore {
  professionalImage(professional: PreviewProfessional): Promise<PreviewImage>;
  genericImage(): Promise<Uint8Array>;
}

/**
 * Images d'aperçu fabriquées à la demande, gardées en mémoire (les 100 dernières : quelques Mo) pour ne pas les
 * redessiner quand WhatsApp, Instagram et chaque destinataire viennent les chercher (question 3 à l'architecte).
 * Une image de secours n'est jamais gardée : la suivante sera retentée.
 */
export function createPreviewImageStore({
  siteHost,
  fontSource,
  maxEntries = 100,
  renderProfessional = renderProfessionalPreviewPng,
  renderGeneric = renderGenericPreviewPng,
  logFailure = (details) => console.error("Aperçu du lien : image non fabriquée", details),
}: PreviewImageStoreOptions): PreviewImageStore {
  const images = new Map<string, Uint8Array>();
  let generic: Promise<Uint8Array> | null = null;

  function genericImage(): Promise<Uint8Array> {
    if (!generic) {
      generic = renderGeneric(siteHost, fontSource);
      generic.catch(() => {
        generic = null;
      });
    }
    return generic;
  }

  return {
    genericImage,
    async professionalImage(professional) {
      const key = `${professional.slug}/${professionalPreviewVersion(professional)}`;
      const cached = images.get(key);
      if (cached) {
        // Remise en dernière position : les images les moins demandées partent en premier.
        images.delete(key);
        images.set(key, cached);
        return { png: cached, isFallback: false };
      }
      try {
        const png = await renderProfessional(professionalPreviewDrawing(professional, siteHost), fontSource);
        images.set(key, png);
        while (images.size > maxEntries) images.delete(images.keys().next().value!);
        return { png, isFallback: false };
      } catch (error) {
        logFailure({ professionalId: professional.id, error: (error as Error | null)?.name ?? "Error" });
        return { png: await genericImage(), isFallback: true };
      }
    },
  };
}

let sharedStore: PreviewImageStore | null = null;

/** Mémoire des images du serveur, avec les polices de `assets/og-fonts` et l'adresse réglée du site. */
export function getPreviewImageStore(): PreviewImageStore {
  sharedStore ??= createPreviewImageStore({
    siteHost: previewSiteHost(process.env),
    fontSource: createFilePreviewFontSource(),
  });
  return sharedStore;
}

/** Durées de mémoire des réponses : un an pour l'adresse à jour, cinq minutes pour une réponse provisoire. */
export const IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, immutable";
export const SHORT_CACHE_CONTROL = "public, max-age=300";

function pngResponse(png: Uint8Array, cacheControl: string): Response {
  return new Response(png as BodyInit, {
    headers: { "Content-Type": "image/png", "Cache-Control": cacheControl },
  });
}

/**
 * Réponse de `/api/apercu/{slug}/{version}` (question 3) : version à jour → l'image, gardée un an ; ancienne
 * version (ancien partage) → l'image actuelle, cinq minutes ; image impossible à dessiner → image générique,
 * cinq minutes ; lien inconnu ou compte en suppression → 404.
 */
export async function previewImageResponse(
  professional: PreviewProfessional | null,
  requestedVersion: string,
  store: PreviewImageStore,
): Promise<Response> {
  if (!professional) {
    return new Response(null, { status: 404, headers: { "Cache-Control": SHORT_CACHE_CONTROL } });
  }
  const { png, isFallback } = await store.professionalImage(professional);
  const isCurrent = !isFallback && requestedVersion === professionalPreviewVersion(professional);
  return pngResponse(png, isCurrent ? IMMUTABLE_CACHE_CONTROL : SHORT_CACHE_CONTROL);
}

/** Réponse de l'image générique (lecture de la base impossible…), cinq minutes. */
export async function genericPreviewImageResponse(store: PreviewImageStore): Promise<Response> {
  return pngResponse(await store.genericImage(), SHORT_CACHE_CONTROL);
}
