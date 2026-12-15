import type { SVGProps } from "react";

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
        d="M57 13C48 9.5 25 10.5 14.5 22.5C7 31.5 11 48 29 51C46 53.5 57.5 45 56 32C55 22 47.5 12.5 35 8"
        fill="none"
        stroke="currentColor"
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="33" cy="31.5" r="5.5" fill="currentColor" />
    </svg>
  );
}
