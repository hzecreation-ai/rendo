import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PRO_HOME_PATH, homePathOf } from "../../../../auth/paths";
import { requireSessionUser } from "../../../../auth/server";
import { getProfessionalOfUser } from "../../../../server/request-professional";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proSpace.agenda");
  return { title: `${t("title")} · Rendo` };
}

/** Agenda (P5), écran provisoire du ticket 008 : remplacé au ticket 016. Sans profil, retour à P2. */
export default async function ProAgendaPage() {
  const user = await requireSessionUser();
  // Profil lu une seule fois par requête, avec le thème de la mise en page (ticket 032-b, CA5).
  const homePath = homePathOf(await getProfessionalOfUser(user.id));
  if (homePath !== PRO_HOME_PATH) redirect(homePath);
  const t = await getTranslations("proSpace.agenda");
  return (
    <>
      <h1 className="font-heading text-title leading-tight font-semibold md:text-title-lg">{t("title")}</h1>
      <p className="text-text-muted">{t("placeholder")}</p>
    </>
  );
}
