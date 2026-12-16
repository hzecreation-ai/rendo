import { areInitialsRightToLeft, initialsCells, initialsScript } from "@rdv/domain";
import { MESSAGES } from "@rdv/i18n";
import { ImageResponse } from "next/og";
import type { CSSProperties } from "react";
import { BRAND_PREVIEW_COLORS } from "../styles/themes/brand-image";
import { PREVIEW_IMAGE_PALETTES, type ProfessionalThemeSet } from "../styles/themes/preview-image-colors";
import {
  type PreviewFont,
  type PreviewFontSource,
  PreviewFontMissingError,
  PREVIEW_FONT_FAMILIES,
  previewFontFamily,
} from "./preview-fonts";
import { fontsCoverText } from "./font-coverage";

/**
 * Images d'aperçu du lien (ticket 017 ; maquette `apercu-du-lien.md`, partie 5, version A validée le 2026-12-15,
 * décision 40.6) : celle d'un professionnel, aux couleurs de son thème avec ses initiales, et l'image générique
 * du produit. PNG de 1200 × 630, dessiné par `ImageResponse` de Next.js (aucune bibliothèque de plus).
 * **Aucun texte** dans l'image d'un professionnel hors ses initiales et l'adresse du site : ni nom, ni métier.
 */
export const PREVIEW_IMAGE_SIZE = { width: 1200, height: 630 } as const;

// Mesures de la planche (dessinée à moitié), à l'échelle de l'image.
const AVATAR_SIZE = 300;
const SLOT_WIDTH = 192;
const SLOT_HEIGHT = 60;
const SLOT_BORDER = 4;
const SLOT_GAP = 28;
const SIDE_PADDING = 68;
const SITE_BOTTOM = 28;
const SITE_FONT_SIZE = 26;
const TOP_BAND_HEIGHT = 16;
const INITIALS_FONT_SIZE = 128;
/** Espace entre deux initiales arabes, chacune dans sa case (environ une espace de la police). */
const ARABIC_INITIALS_GAP = 36;

/** Ce que l'image d'un professionnel montre : rien d'autre que son thème, ses initiales et le sens de sa langue. */
export interface ProfessionalPreviewDrawing {
  themeSet: ProfessionalThemeSet;
  /** Initiales de la pastille de C1 (`initialsOf`). */
  initials: string;
  /** Professionnel en arabe : image inversée (forme pleine dans la colonne de droite). */
  isRightToLeft: boolean;
  /** Adresse du site écrite en bas (« rendo.ma »). */
  siteHost: string;
}

function SlotColumn({
  hasFilledSlot,
  palette,
}: {
  hasFilledSlot: boolean;
  palette: (typeof PREVIEW_IMAGE_PALETTES)[ProfessionalThemeSet];
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {[0, 1, 2].map((index) => {
        const isFilled = hasFilledSlot && index === 1;
        return (
          <div
            key={index}
            style={{
              width: SLOT_WIDTH,
              height: SLOT_HEIGHT,
              marginTop: index === 0 ? 0 : SLOT_GAP,
              borderRadius: palette.slotRadius,
              border: `${SLOT_BORDER}px solid ${isFilled ? palette.slotFilled : palette.slotBorder}`,
              background: isFilled ? palette.slotFilled : palette.slotBackground,
            }}
          />
        );
      })}
    </div>
  );
}

/*
 * Mise en page sans aucune position « gauche / droite » écrite (règle des propriétés logiques du projet) : un
 * élément placé en absolu sans abscisse part du bord de l'image ; les colonnes et la pastille sont rangées par
 * une ligne flexible. L'image ne suit pas le sens de la page : son inversion en arabe est dessinée (colonne
 * pleine à la fin de la ligne).
 */

function SiteHost({ host, color, fontFamily }: { host: string; color: string; fontFamily?: string }) {
  return (
    <div
      style={{
        position: "absolute",
        bottom: SITE_BOTTOM,
        width: PREVIEW_IMAGE_SIZE.width,
        display: "flex",
        justifyContent: "center",
        ...(fontFamily ? { fontFamily } : {}),
        fontSize: SITE_FONT_SIZE,
        fontWeight: 400,
        letterSpacing: SITE_FONT_SIZE * 0.02,
        lineHeight: 1.2,
        color,
      }}
    >
      {host}
    </div>
  );
}

function ProfessionalPreview({
  drawing,
  fontFamily,
}: {
  drawing: ProfessionalPreviewDrawing;
  fontFamily?: string;
}) {
  const palette = PREVIEW_IMAGE_PALETTES[drawing.themeSet];
  const cells = initialsCells(drawing.initials);
  const initialsStyle: CSSProperties = {
    ...(fontFamily ? { fontFamily } : {}),
    fontSize: INITIALS_FONT_SIZE,
    fontWeight: 600,
    lineHeight: 1,
    color: palette.avatarText,
  };
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        background: palette.background,
      }}
    >
      {palette.topBand ? (
        <div
          style={{
            position: "absolute",
            top: 0,
            width: PREVIEW_IMAGE_SIZE.width,
            height: TOP_BAND_HEIGHT,
            background: palette.topBand,
          }}
        />
      ) : null}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: `0 ${SIDE_PADDING}px`,
        }}
      >
        {/* Colonne de début (première en français, dernière en arabe) : sa deuxième forme est pleine. */}
        <SlotColumn hasFilledSlot={!drawing.isRightToLeft} palette={palette} />
        <div
          style={{
            width: AVATAR_SIZE,
            height: AVATAR_SIZE,
            borderRadius: palette.avatarRadius,
            background: palette.avatarBackground,
            display: "flex",
            // Initiales arabes : une case par lettre, placées sans compter sur le sens d'écriture simplifié du
            // moteur d'image. Sens du nom, comme `dir="auto"` de la pastille de la page (BUG-006) : première lettre
            // à droite si elle est arabe, à gauche sinon (« Coach كريم » : « C » à gauche).
            flexDirection: areInitialsRightToLeft(drawing.initials) ? "row-reverse" : "row",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {cells.flatMap((cell, index) => [
            ...(index === 0 ? [] : [<div key={`gap-${index}`} style={{ width: ARABIC_INITIALS_GAP }} />]),
            <div key={index} style={{ ...initialsStyle, display: "flex" }}>
              {cell}
            </div>,
          ])}
        </div>
        <SlotColumn hasFilledSlot={drawing.isRightToLeft} palette={palette} />
      </div>
      <SiteHost host={drawing.siteHost} color={palette.siteText} fontFamily={fontFamily} />
    </div>
  );
}

async function toPng(response: ImageResponse): Promise<Uint8Array> {
  return new Uint8Array(await response.arrayBuffer());
}

/**
 * PNG de l'image d'un professionnel. Lève une erreur si elle ne peut pas être dessinée : police du thème absente,
 * ou **une lettre à dessiner (initiales, adresse du site) absente de la police du thème** (table `cmap` lue par
 * `fontsCoverText`), échec du moteur. L'appelant sert alors l'image générique (CA2 sexies).
 *
 * Le moteur d'image de Next.js irait chercher chez Google Fonts toute lettre absente des polices fournies, en
 * envoyant le texte dans l'adresse (chargeur de secours sans option pour le couper) : il ne reçoit donc que des
 * lettres que la police fournie sait dessiner, et jamais sa police par défaut pour des initiales.
 */
export async function renderProfessionalPreviewPng(
  drawing: ProfessionalPreviewDrawing,
  fontSource: PreviewFontSource,
): Promise<Uint8Array> {
  const script = initialsScript(drawing.initials);
  if (script === "other") throw new PreviewFontMissingError("alphabet des initiales");
  const family = previewFontFamily(drawing.themeSet, script);
  const fonts = await fontSource.load(family);
  const familyName = PREVIEW_FONT_FAMILIES[family].name;
  if (!fonts) throw new PreviewFontMissingError(familyName);
  if (!fontsCoverText(fonts, `${drawing.initials}${drawing.siteHost}`)) {
    throw new PreviewFontMissingError(`${familyName} (lettre absente)`);
  }
  return toPng(
    new ImageResponse(<ProfessionalPreview drawing={drawing} fontFamily={familyName} />, {
      ...PREVIEW_IMAGE_SIZE,
      fonts: fonts satisfies PreviewFont[],
    }),
  );
}

/** Symbole du logo, « le jour entouré » (docs/design/logo.md), en tracés : aucune police nécessaire. */
function LogoMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64">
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
  );
}

/**
 * Image générique du produit (CA3) : fond crème, symbole prune de 220 px, « Rendo » en Fraunces 88 px,
 * « rendo.ma » en bas. Aucune donnée : c'est aussi l'image de secours d'un professionnel (CA2 sexies).
 * Sans le fichier de Fraunces (ou s'il n'a pas une des lettres), le texte prend la police par défaut du moteur,
 * qui a toutes les lettres de « Rendo » et d'une adresse de site (toujours en ASCII : `URL.host` écrit les noms
 * de domaine accentués en punycode) : rien n'est jamais cherché sur Internet, et cette image ne peut pas échouer.
 */
export async function renderGenericPreviewImage(
  siteHost: string,
  fontSource: PreviewFontSource,
): Promise<ImageResponse> {
  const loaded = await fontSource.load("fraunces");
  const fonts =
    loaded && fontsCoverText(loaded, `${MESSAGES.fr.preview.generic.title}${siteHost}`) ? loaded : null;
  const fontFamily = fonts ? PREVIEW_FONT_FAMILIES.fraunces.name : undefined;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: BRAND_PREVIEW_COLORS.background,
      }}
    >
      <LogoMark size={220} />
      <div
        style={{
          display: "flex",
          marginTop: 20,
          ...(fontFamily ? { fontFamily } : {}),
          fontSize: 88,
          fontWeight: 600,
          lineHeight: 1,
          color: BRAND_PREVIEW_COLORS.name,
        }}
      >
        {MESSAGES.fr.preview.generic.title}
      </div>
      <SiteHost host={siteHost} color={BRAND_PREVIEW_COLORS.siteText} fontFamily={fontFamily} />
    </div>,
    { ...PREVIEW_IMAGE_SIZE, ...(fonts ? { fonts } : {}) },
  );
}

/** PNG de l'image générique. */
export async function renderGenericPreviewPng(
  siteHost: string,
  fontSource: PreviewFontSource,
): Promise<Uint8Array> {
  return toPng(await renderGenericPreviewImage(siteHost, fontSource));
}
