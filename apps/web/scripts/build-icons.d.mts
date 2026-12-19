// Types de `build-icons.mjs`, pour `src/app-icons.test.ts` (ticket 053), le manifeste (ticket 023) et l'écran de
// démarrage de l'appli Android (ticket 025).
export interface IconVariant {
  scale: number;
  strokeWidth: number;
  dotRadius: number;
  /** `null` : pas de fond (transparent). */
  background: string | null;
  ink: string;
  cornerRadius: number;
}

export type IconVariantName =
  "tab16" | "tab32" | "homeScreen" | "installAny" | "installMaskable" | "installMonochrome";

export interface InstallIcon {
  file: string;
  size: number;
  variant: IconVariantName;
  purpose: "any" | "maskable" | "monochrome";
}

export const PLUM: string;
export const CREAM: string;
export const ICON_VARIANTS: Record<IconVariantName, IconVariant>;
export const INSTALL_ICONS: readonly InstallIcon[];
export function iconSvg(variant: IconVariant): string;
export function packIco(images: { size: number; png: Buffer }[]): Buffer;

// Écran de démarrage de l'appli Android (ticket 025).
export const INK: string;
export const SPLASH_WORDMARK: {
  d: string;
  left: number;
  right: number;
  top: number;
  baseline: number;
  capTop: number;
};
export const SPLASH: { sizeDp: number; symbolBoxDp: number; capHeightDp: number; gapDp: number };
export const SPLASH_DENSITIES: readonly { folder: string; size: number }[];
export function symbolBottom(variant: Pick<IconVariant, "strokeWidth" | "dotRadius">): number;
export function splashLayout(): {
  symbol: { dx: number; dy: number; scale: number; bottom: number };
  word: { dx: number; dy: number; scale: number; top: number; bottom: number; left: number; right: number };
};
export function splashSvg(): string;
