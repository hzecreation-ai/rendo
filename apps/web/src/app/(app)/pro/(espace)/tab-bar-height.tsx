"use client";

import { useEffect, useRef } from "react";

/** Variable CSS : hauteur des onglets du bas (0 quand ils sont cachés). */
export const TAB_BAR_HEIGHT_VAR = "--pro-tab-bar-height";

/**
 * Publie la hauteur de la barre d'onglets du bas (ticket 016-a), pour qu'une barre collée en bas d'écran (celle de
 * P4) se pose au-dessus au lieu de passer dessous. Placé dans la barre ; ne rend rien.
 */
export function TabBarHeight() {
  const markerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const bar = markerRef.current?.parentElement;
    if (!bar) return;
    const root = document.documentElement;
    const publish = () => root.style.setProperty(TAB_BAR_HEIGHT_VAR, `${bar.offsetHeight}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.style.removeProperty(TAB_BAR_HEIGHT_VAR);
    };
  }, []);

  return <span ref={markerRef} hidden />;
}
