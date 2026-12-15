"use client";

import { useSyncExternalStore } from "react";

// État du navigateur partagé par les formulaires de la mise en route (P2 au ticket 009, P3 au ticket 010).

/** Hauteur d'écran, en tailles de texte, à partir de laquelle la barre du bas reste fixée (maquettes P2 et P3). */
const STICKY_BAR_MIN_HEIGHT_EM = 30;

/**
 * Suivi de la hauteur de l'écran et de la taille du texte. Une requête `@media (min-height: 30em)` ne suffit pas :
 * ses `em` valent la taille de texte par défaut du navigateur, pas celle choisie par la personne (police à 200 %).
 */
function subscribeToViewport(onChange: () => void): () => void {
  window.addEventListener("resize", onChange);
  const observer = new ResizeObserver(onChange);
  observer.observe(document.documentElement);
  return () => {
    window.removeEventListener("resize", onChange);
    observer.disconnect();
  };
}

/** L'écran fait-il au moins 30 em de haut, avec la taille de texte réelle de la page ? */
function isTallEnoughForStickyBar(): boolean {
  const rootFontPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  return window.innerHeight / rootFontPx >= STICKY_BAR_MIN_HEIGHT_EM;
}

/** Barre du bas fixée ? Sans JavaScript (ou avant qu'il ne tourne) : non, la barre reste à la fin du contenu. */
export function useIsBarSticky(): boolean {
  return useSyncExternalStore(subscribeToViewport, isTallEnoughForStickyBar, () => false);
}

/** Le navigateur se croit-il en ligne ? (suivi des événements `online` / `offline`). */
function subscribeToNetwork(onChange: () => void): () => void {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

export function useIsOnline(): boolean {
  return useSyncExternalStore(
    subscribeToNetwork,
    () => navigator.onLine,
    () => true,
  );
}

const subscribeToNothing = () => () => {};

/** Vrai une fois que React a pris la main dans le navigateur (faux dans la page envoyée par le serveur). */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}
