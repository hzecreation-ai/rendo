import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { landingMetadata } from "../../landing/landing-metadata";
import { LandingPage } from "../../landing/landing-page";

/** Page de présentation du produit, `/`, en français (ticket 033). Rendue à l'avance (test e2e `presentation.spec.ts`). */
export function generateMetadata(): Promise<Metadata> {
  return landingMetadata("fr");
}

export default function Page() {
  setRequestLocale("fr");
  return <LandingPage locale="fr" />;
}
