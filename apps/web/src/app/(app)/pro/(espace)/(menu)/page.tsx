import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requireReadyPro } from "../../../../../server/pro-guard";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proSpace.agenda");
  return { title: `${t("title")} · Rendo` };
}

/**
 * Agenda (P5), écran provisoire du ticket 008 : remplacé au ticket 016. Tant que la mise en route n'est pas finie
 * (profil ou numéro manquant), retour à P2 (ticket 009, CA6).
 */
export default async function ProAgendaPage() {
  await requireReadyPro();
  const t = await getTranslations("proSpace.agenda");
  return (
    <>
      <h1 className="font-heading text-title leading-tight font-semibold md:text-title-lg">{t("title")}</h1>
      <p className="text-text-muted">{t("placeholder")}</p>
    </>
  );
}
