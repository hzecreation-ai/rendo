// Types de `build-icons.mjs`, pour `src/app-icons.test.ts` (ticket 053).
export interface IconVariant {
  scale: number;
  strokeWidth: number;
  dotRadius: number;
  background: string;
  ink: string;
  cornerRadius: number;
}

export const PLUM: string;
export const CREAM: string;
export const ICON_VARIANTS: { tab16: IconVariant; tab32: IconVariant; homeScreen: IconVariant };
export function iconSvg(variant: IconVariant): string;
export function packIco(images: { size: number; png: Buffer }[]): Buffer;
