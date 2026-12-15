import type { ReactNode } from "react";
import { requireSessionUser } from "../../../../auth/server";
import { ThemeScope } from "../../../../components/theme-scope";
import { getPageTheme } from "../../../../server/request-professional";

/**
 * Espace du professionnel (pages sous `/pro/…`, sauf P1) : réservé aux personnes connectées ; sans session,
 * retour à P1 (ticket 008, CA7). Chaque page le vérifie aussi, par la garde de `server/pro-guard.ts` : une mise en
 * page n'est pas recalculée à chaque navigation, la page si.
 *
 * Thème du professionnel connecté (ticket 032-b, CA1) : A « Argile » tant que son profil n'existe pas (P2), puis
 * celui de son profil, lu une seule fois par requête avec le reste du compte (CA5). Seul `ThemeScope` de ces
 * pages : un écran ajouté ici prend le thème sans code de plus (CA2).
 *
 * Deux sortes d'écrans dessous (ticket 009) : la mise en route (P2 et P3, bandeau « Étape … sur 2 », sans menu ;
 * ticket 011-b) et les écrans de l'espace (agenda du groupe `(menu)`, P4 « Votre lien »), dans `ProMenuFrame`.
 */
export default async function ProSpaceLayout({ children }: { children: ReactNode }) {
  const user = await requireSessionUser();
  const theme = await getPageTheme({ kind: "pro-space", userId: user.id });
  return (
    <ThemeScope theme={theme} className="flex min-h-dvh flex-col">
      {children}
    </ThemeScope>
  );
}
