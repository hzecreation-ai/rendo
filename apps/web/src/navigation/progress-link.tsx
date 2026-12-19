"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { linkTargetOf, navigationProgress } from "./navigation-progress-store";

/**
 * Lien de Next.js de l'espace du professionnel et de « Mes rendez-vous » du client (ticket 027-b), branché sur la
 * barre de chargement commune (ticket 046) : quand Next.js lance la navigation (`onNavigate`, appui ordinaire
 * seulement), la barre se met à attendre l'écran suivant ; le même lien rappuyé pendant l'attente est annulé (une
 * seule navigation, CA3).
 *
 * À utiliser à la place de `next/link` partout où `NavigationProgress` est monté : espace du professionnel, C7
 * « Mes rendez-vous » et C4 ouvert depuis C7 (`/mes-rendez-vous/…`, avis de l'architecte du 2026-12-19, partie 6).
 * Les liens `<a>` ordinaires (rechargement complet) sont suivis par `NavigationProgress` lui-même ; un lien dont un
 * script empêche la navigation (ouvrir un encadré, changer la période de l'agenda) ne lance jamais la barre.
 */
export function ProgressLink({ onNavigate, ...props }: ComponentProps<typeof Link> & { href: string }) {
  return (
    <Link
      {...props}
      onNavigate={(event) => {
        onNavigate?.(event);
        const target = linkTargetOf(props.href, window.location.href);
        if (target !== null && navigationProgress.clickLink(target) === "duplicate") event.preventDefault();
      }}
    />
  );
}
