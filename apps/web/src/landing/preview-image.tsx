import { ImageResponse } from "next/og";
import { BRAND_PREVIEW_COLORS } from "../styles/themes/brand-image";

/** Taille de l'image d'aperçu d'un lien (WhatsApp, réseaux) : docs/design/logo.md. */
export const PREVIEW_IMAGE_SIZE = { width: 1200, height: 630 };

/**
 * Image d'aperçu du lien du produit (ticket 033, CA6 ; ADR 007 : identité du produit, jamais un thème) :
 * le symbole du logo, crème sur fond prune (logo.md). Dessinée une fois, à la construction du site.
 * Le nom « Rendo » s'y ajoutera avec le logo définitif du designer (nom dessiné en tracés, sans police).
 */
export function renderPreviewImage(): ImageResponse {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: BRAND_PREVIEW_COLORS.background,
      }}
    >
      <svg width="320" height="320" viewBox="0 0 64 64">
        <path
          d="M57 13C48 9.5 25 10.5 14.5 22.5C7 31.5 11 48 29 51C46 53.5 57.5 45 56 32C55 22 47.5 12.5 35 8"
          fill="none"
          stroke={BRAND_PREVIEW_COLORS.mark}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="33" cy="31.5" r="5.5" fill={BRAND_PREVIEW_COLORS.mark} />
      </svg>
    </div>,
    PREVIEW_IMAGE_SIZE,
  );
}
