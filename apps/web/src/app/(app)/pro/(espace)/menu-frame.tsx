import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { SignOutButton } from "./sign-out-button";

/**
 * Cadre des écrans de l'espace du professionnel, une fois la mise en route finie (agenda…) : partagé par la mise
 * en page du groupe `(menu)` et par P4 « Votre lien » ouvert hors de la mise en route (ticket 011), qui vit hors du
 * groupe parce qu'il sert aussi d'étape 3 sur 3. Le menu de l'espace s'ajoutera ici (entrées « Agenda »,
 * « Clients », « Votre lien », « Réglages ») ; le lien « Se déconnecter » est provisoire : il rejoint les Réglages
 * au ticket 020.
 */
export async function ProMenuFrame({ children }: { children: ReactNode }) {
  const t = await getTranslations("proSpace");
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-x-3 border-b border-border px-4 py-2 md:px-8">
        <p className="font-heading text-subtitle font-semibold">
          <bdi>Rendo</bdi>
        </p>
        <SignOutButton label={t("signOut")} />
      </header>
      {children}
    </>
  );
}
