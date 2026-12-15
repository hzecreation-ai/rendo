import type { ReactNode } from "react";
import type { AccessLinkPurpose } from "../server/page-theme";
import { getPageTheme } from "../server/request-professional";
import { ThemeScope } from "./theme-scope";

/**
 * Mise en page des pages ouvertes par un lien personnel de rendez-vous (ticket 032-b, CA1 à CA3) : C4
 * (`/rdv/{jeton}`, usage `MANAGE`) et C5 (`/visio/{jeton}`, usage `JOIN_VIDEO`), y compris C4 ouvert depuis
 * « Mes rendez-vous » (ADR 007). Thème du professionnel du rendez-vous ; jeton inconnu, expiré, d'un autre usage
 * ou professionnel en cours de suppression : identité du produit (la page affichera « lien expiré », sans dire
 * pourquoi). Seul `ThemeScope` de ces pages : les écrans des tickets 021-e et 022-c le reçoivent sans code de plus.
 */
export async function AppointmentLinkLayout({
  token,
  purpose,
  children,
}: {
  token: string;
  purpose: AccessLinkPurpose;
  children: ReactNode;
}) {
  const theme = await getPageTheme({ kind: "appointment-link", token, purpose });
  return (
    <ThemeScope theme={theme} className="flex min-h-dvh flex-col">
      {children}
    </ThemeScope>
  );
}
