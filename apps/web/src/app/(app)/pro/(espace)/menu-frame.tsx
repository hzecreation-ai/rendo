import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { PRO_HOME_PATH } from "../../../../auth/paths";
import { SignOutButton } from "./sign-out-button";

/**
 * Cadre des écrans de l'espace du professionnel, une fois la mise en route finie : partagé par la mise en page du
 * groupe `(menu)` (agenda) et par P4 « Votre lien » (ticket 011), qui vit hors du groupe pour garder son adresse
 * `/pro/lien`. Le nom « Rendo » ramène à l'agenda (ticket 011-b, CA6) : sur iPhone, le site ajouté à l'écran
 * d'accueil n'a pas de bouton « retour ». Le menu de l'espace s'ajoutera ici au ticket 016 ; le lien
 * « Se déconnecter » est provisoire : il rejoint les Réglages au ticket 020.
 */
export async function ProMenuFrame({ children }: { children: ReactNode }) {
  const t = await getTranslations("proSpace");
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-x-3 border-b border-border px-4 py-2 md:px-8">
        {/* Nom accessible « Rendo, votre agenda » : il commence par le texte visible. */}
        <Link
          href={PRO_HOME_PATH}
          aria-label={t("homeLink")}
          className="inline-flex min-h-12 items-center px-1 font-heading text-subtitle font-semibold"
        >
          <bdi>Rendo</bdi>
        </Link>
        <SignOutButton label={t("signOut")} />
      </header>
      {children}
    </>
  );
}
