import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { PRO_LINK_PATH } from "../../../../../auth/paths";
import { buttonClassName } from "../../../../../components/ui/button";
import { requireReadyPro } from "../../../../../server/pro-guard";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proSpace.agenda");
  return { title: `${t("title")} · Rendo` };
}

/**
 * Agenda (P5), écran provisoire du ticket 008 : remplacé au ticket 016. Tant que la mise en route n'est pas finie
 * (profil ou numéro manquant), retour à P2 (ticket 009, CA6).
 * Ticket 011-b (décision 38) : la mise en route s'arrête ici ; le bouton « Votre lien de réservation » ouvre P4.
 * C'est l'action principale de l'écran : un lien rendu par le serveur, qui marche sans JavaScript. Sur téléphone,
 * pleine largeur dans le fil de la page ; sur ordinateur, largeur de son texte.
 */
export default async function ProAgendaPage() {
  await requireReadyPro();
  const t = await getTranslations("proSpace.agenda");
  return (
    <>
      <h1 className="font-heading text-title leading-tight font-semibold md:text-title-lg">{t("title")}</h1>
      <p className="text-text-muted">{t("placeholder")}</p>
      <p className="mt-2">{t("linkHint")}</p>
      <Link
        href={PRO_LINK_PATH}
        className={`${buttonClassName({ isBlock: true })} md:inline-flex md:w-auto md:self-start`}
      >
        {t("openLink")}
      </Link>
    </>
  );
}
