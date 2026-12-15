import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { SignOutButton } from "../sign-out-button";

/**
 * Écrans de l'espace du professionnel, une fois la mise en route finie (agenda…). Le lien « Se déconnecter » est
 * provisoire : il rejoint les Réglages au ticket 020.
 */
export default async function ProMenuLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations("proSpace");
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-x-3 border-b border-border px-4 py-2 md:px-8">
        <p className="font-heading text-subtitle font-semibold">
          <bdi>Rendo</bdi>
        </p>
        <SignOutButton label={t("signOut")} />
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-6 md:px-8 md:py-10">
        {children}
      </main>
    </>
  );
}
