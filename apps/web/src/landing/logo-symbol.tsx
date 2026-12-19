import type { SVGProps } from "react";

/** Tracé du trait de stylo du symbole, dans un carré de 64 (repris par la page « hors ligne », ticket 023). */
export const LOGO_LOOP_PATH =
  "M57 13C48 9.5 25 10.5 14.5 22.5C7 31.5 11 48 29 51C46 53.5 57.5 45 56 32C55 22 47.5 12.5 35 8";

/** Point entouré du symbole (centre et rayon, carré de 64). */
export const LOGO_DOT = { cx: 33, cy: 31.5, r: 5.5 } as const;

/**
 * Symbole du logo, proposition 3 « Le jour entouré » (docs/design/logo.md, validée par le porteur le
 * 2026-12-14) : un trait de stylo qui entoure un point. Dessin de la planche `identite/logo.html`, en attendant
 * les fichiers définitifs du designer. Couleur du texte autour (`currentColor`) ; jamais retourné en arabe.
 * Décoratif : le nom du produit est écrit à côté.
 */
export function LogoSymbol(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" {...props}>
      <path
        d={LOGO_LOOP_PATH}
        fill="none"
        stroke="currentColor"
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={LOGO_DOT.cx} cy={LOGO_DOT.cy} r={LOGO_DOT.r} fill="currentColor" />
    </svg>
  );
}
