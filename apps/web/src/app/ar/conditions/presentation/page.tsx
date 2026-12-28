import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { landingMetadata } from "../../../../landing/landing-metadata";
import { LandingPage } from "../../../../landing/landing-page";

/** Page de présentation, en arabe, avec le lien vers les conditions de l'abonnement : voir `landing/landing-variant.ts`. */
export function generateMetadata(): Promise<Metadata> {
  return landingMetadata("ar");
}

export default function Page() {
  setRequestLocale("ar");
  return <LandingPage locale="ar" hasTermsLink />;
}
