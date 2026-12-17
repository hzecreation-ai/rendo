import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PRO_HOME_PATH } from "../../../../../../auth/paths";
import { buttonClassName } from "../../../../../../components/ui/button";
import { ProMenuFrame } from "../../menu-frame";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proAppointment.notFound");
  return { title: t("title") };
}

/**
 * Rendez-vous introuvable sur P6 (ticket 018, CA4 ; maquette P6, état 3f) : supprimé avec la fiche du client, d'un
 * autre professionnel, ou adresse fausse. Même page dans tous les cas : rien ne dit qu'il existe chez un autre.
 * « Retour à l'agenda » est la seule action. Dans le thème du professionnel connecté, réponse 404.
 */
export default async function ProAppointmentNotFound() {
  const t = await getTranslations("proAppointment");
  return (
    <ProMenuFrame
      current="agenda"
      secondary={{ backHref: PRO_HOME_PATH, backLabel: t("backLabel"), title: t("title") }}
    >
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 pt-6 pb-6 [overflow-wrap:anywhere] @min-[56em]/frame:px-10 @min-[56em]/frame:pt-10">
        <h1 className="font-heading text-title leading-tight font-semibold @min-[56em]/frame:text-title-lg">
          {t("notFound.title")}
        </h1>
        <p className="text-text-muted">{t("notFound.text")}</p>
        <a
          href={PRO_HOME_PATH}
          className={`${buttonClassName({ isBlock: true })} @min-[56em]/frame:inline-flex @min-[56em]/frame:w-auto @min-[56em]/frame:self-start`}
        >
          {t("notFound.action")}
        </a>
      </main>
    </ProMenuFrame>
  );
}
