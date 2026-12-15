import { isWellFormedSlug } from "@rdv/domain";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ThemeScope } from "../../../components/theme-scope";
import { getPageTheme, getVisibleProfessionalOfSlug } from "../../../server/request-professional";

/**
 * Pages du lien d'un professionnel (`/{slug}` et ses sous-pages : C1, C2, C3 ; ticket 032-b, CA1 à CA3) : thème
 * du professionnel du lien. Lien inconnu ou professionnel en cours de suppression : page « introuvable », à
 * l'identité du produit, la même dans les deux cas (rien n'est révélé). Seul `ThemeScope` de ces pages : un
 * écran ajouté sous `[slug]` prend le thème sans code de plus. Le professionnel est lu une seule fois par
 * requête : la page le relit par `getVisibleProfessionalOfSlug`, sans nouvelle requête (CA5).
 */
export default async function BookingLinkLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // Toute adresse inconnue à un seul niveau arrive ici (`/favicon.ico`…) : ce qui ne peut pas être un lien
  // répond « introuvable » sans interroger la base (forme du ticket 009, CA4).
  if (!isWellFormedSlug(slug)) notFound();
  if (!(await getVisibleProfessionalOfSlug(slug))) notFound();
  const theme = await getPageTheme({ kind: "booking-link", slug });
  return (
    <ThemeScope theme={theme} className="flex min-h-dvh flex-col">
      {children}
    </ThemeScope>
  );
}
