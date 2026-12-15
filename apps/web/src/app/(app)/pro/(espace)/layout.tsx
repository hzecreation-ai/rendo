import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { requireSessionUser } from "../../../../auth/server";
import { ThemeScope } from "../../../../components/theme-scope";
import { DEFAULT_THEME_SET } from "../../../../styles/themes/theme-sets";
import { signOutAction } from "./actions";

/**
 * Espace du professionnel (pages sous `/pro/…`, sauf P1) : réservé aux personnes connectées ; sans session,
 * retour à P1 (ticket 008, CA7). Chaque page le vérifie aussi par `requireSessionUser()` : une mise en page
 * n'est pas recalculée à chaque navigation, la page si.
 *
 * Thème A « Argile » (thème par défaut d'un professionnel) en attendant la lecture de son thème (ticket 032-b). Le lien « Se déconnecter » est
 * provisoire : il rejoint les Réglages au ticket 020.
 */
export default async function ProSpaceLayout({ children }: { children: ReactNode }) {
  await requireSessionUser();
  const t = await getTranslations("proSpace");
  return (
    <ThemeScope theme={DEFAULT_THEME_SET} className="flex min-h-dvh flex-col">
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
