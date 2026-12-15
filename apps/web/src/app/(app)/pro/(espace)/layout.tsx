import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { requireSessionUser } from "../../../../auth/server";
import { ThemeScope } from "../../../../components/theme-scope";
import { getPageTheme } from "../../../../server/request-professional";
import { signOutAction } from "./actions";

/**
 * Espace du professionnel (pages sous `/pro/…`, sauf P1) : réservé aux personnes connectées ; sans session,
 * retour à P1 (ticket 008, CA7). Chaque page le vérifie aussi par `requireSessionUser()` : une mise en page
 * n'est pas recalculée à chaque navigation, la page si.
 *
 * Thème du professionnel connecté (ticket 032-b, CA1) : A « Argile » tant que son profil n'existe pas (P2), puis
 * celui de son profil, lu une seule fois par requête avec le reste du profil (CA5). Seul `ThemeScope` de ces
 * pages : un écran ajouté ici prend le thème sans code de plus (CA2). Le lien « Se déconnecter » est
 * provisoire : il rejoint les Réglages au ticket 020.
 */
export default async function ProSpaceLayout({ children }: { children: ReactNode }) {
  const user = await requireSessionUser();
  const [theme, t] = await Promise.all([
    getPageTheme({ kind: "pro-space", userId: user.id }),
    getTranslations("proSpace"),
  ]);
  return (
    <ThemeScope theme={theme} className="flex min-h-dvh flex-col">
      <header className="flex flex-wrap items-center justify-between gap-x-3 border-b border-border px-4 py-2 md:px-8">
        <p className="font-heading text-subtitle font-semibold">
          <bdi>Rendo</bdi>
        </p>
        <form action={signOutAction}>
          <button
            type="submit"
            className="inline-flex min-h-12 cursor-pointer items-center px-1 font-semibold text-primary-text underline underline-offset-[3px]"
          >
            {t("signOut")}
          </button>
        </form>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-6 md:px-8 md:py-10">
        {children}
      </main>
    </ThemeScope>
  );
}
