import { setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";
import { landingLayoutMetadata, landingViewport } from "../../landing/landing-metadata";
import { LandingRoot } from "../../landing/landing-root";
import "../globals.css";

/**
 * Mise en page racine mince de la page de présentation, `/`, en français (ticket 033, CA1 bis ; ADR 007,
 * « Complément du 2026-12-14 », point 1). La langue est fixée ici, avant tout : la page est rendue à l'avance.
 */
export const metadata = landingLayoutMetadata();
export const viewport = landingViewport;

export default function LandingLayout({ children }: { children: ReactNode }) {
  setRequestLocale("fr");
  return <LandingRoot locale="fr">{children}</LandingRoot>;
}
