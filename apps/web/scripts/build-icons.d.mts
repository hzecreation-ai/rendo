// Types de `build-icons.mjs`, pour `src/app-icons.test.ts` (ticket 053) et le manifeste (ticket 023).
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
