import { formatClientPhone } from "@rdv/domain";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { cache } from "react";
import { PRO_HOME_PATH } from "../../../../../../auth/paths";
import { BackIcon, ChatIcon } from "../../../../../../components/ui/icons";
import { agendaScopeOf } from "../../../../../../server/agenda/agenda-request-context";
import { requireReadyPro } from "../../../../../../server/pro-guard";
import { ProMenuFrame } from "../../menu-frame";

type Params = Promise<{ id: string }>;

/** Fiche du professionnel connecté (identifiant tiré de la session) ; `null` si elle est inconnue ou d'un autre. */
const readClient = cache(async (id: string) => {
  const { professional } = await requireReadyPro();
  return agendaScopeOf(professional).getClient(id);
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const client = await readClient((await params).id);
  return client ? { title: client.displayName } : {};
}

/**
 * Fiche du client, **provisoire** (ticket 018, CA1) : « Voir la fiche du client » de l'écran P6 y mène tant que
 * l'écran P8 du ticket 019 n'existe pas ; 019 la remplacera à la même adresse. Elle redit le nom de la fiche et le
 * numéro, avec les textes déjà fixés pour P6, et ramène à l'agenda. Une fiche d'un autre professionnel, ou
 * inconnue : « introuvable », sans rien révéler.
 */
export default async function ProvisionalClientPage({ params }: { params: Params }) {
  const [{ id }, t] = await Promise.all([params, getTranslations("proAppointment")]);
  const client = await readClient(id);
  if (!client) notFound();
  return (
    <ProMenuFrame
      current="agenda"
      secondary={{ backHref: PRO_HOME_PATH, backLabel: t("backLabel"), title: t("section.client") }}
    >
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 pt-4 pb-6 [overflow-wrap:anywhere] @min-[56em]/frame:px-10 @min-[56em]/frame:pt-8">
        <a
          href={PRO_HOME_PATH}
          className="hidden min-h-12 items-center gap-1.5 self-start px-1 font-semibold text-primary-text underline underline-offset-[3px] @min-[56em]/frame:inline-flex"
        >
          <BackIcon className="rtl:-scale-x-100" />
          {t("back")}
        </a>
        <h1 className="font-heading text-title leading-tight font-semibold @min-[56em]/frame:text-title-lg">
          <bdi>{client.displayName}</bdi>
        </h1>
        <p className="flex items-start gap-2.5">
          <ChatIcon className="mt-[0.1em] text-text-muted @max-[20em]/frame:hidden" />
          <span>
            <span className="sr-only">{`${t("phoneLabel")} `}</span>
            <span dir="ltr" className="font-semibold [unicode-bidi:isolate]">
              {formatClientPhone(client.phoneE164)}
            </span>
          </span>
        </p>
      </main>
    </ProMenuFrame>
  );
}
