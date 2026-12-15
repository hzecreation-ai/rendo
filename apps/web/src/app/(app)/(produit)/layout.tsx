import type { ReactNode } from "react";
import { ThemeScope } from "../../../components/theme-scope";
import { getPageTheme } from "../../../server/request-professional";

/**
 * Pages du produit (ticket 032-b, CA2 et CA3 ; ADR 007) : P1 (`/pro/connexion`) et, aux tickets suivants, les
 * pages communes à tous (confidentialité, suppression de compte, connexion et « Mes rendez-vous » du client).
 * Toujours l'identité du produit, avec ou sans session : aucun professionnel précis n'est concerné. Seul
 * `ThemeScope` de ces pages : un écran ajouté dans ce groupe prend l'identité du produit sans code de plus.
 * Hors de ce groupe : la page de présentation (`/`, `/ar`), qui a ses propres mises en page racines.
 */
export default async function ProductPagesLayout({ children }: { children: ReactNode }) {
  const theme = await getPageTheme({ kind: "product" });
  return (
    <ThemeScope theme={theme} className="flex min-h-dvh flex-col">
      {children}
    </ThemeScope>
  );
}
