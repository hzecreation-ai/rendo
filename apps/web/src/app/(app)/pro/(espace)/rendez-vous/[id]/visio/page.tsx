import type { ProAppointmentDetail } from "@rdv/db";
import { capitalizeFirst, formatAgendaDay, formatTimeOfDay, getCalendarDay } from "@rdv/domain";
import type { Metadata } from "next";
import { notFound, unstable_rethrow } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { cache } from "react";
import { BackIcon } from "../../../../../../../components/ui/icons";
import { proAppointmentPath } from "../../../../../../../pro-appointment/pro-appointment-flow";
import { agendaScopeOf, requestLocale } from "../../../../../../../server/agenda/agenda-request-context";
import { isVideoVisible } from "../../../../../../../server/feature-flags";
import { requireReadyPro } from "../../../../../../../server/pro-guard";
import { buildVideoCallLabels } from "../../../../../../../server/video/video-call-labels";
import { buildVideoInitialState } from "../../../../../../../server/video/video-initial-state";
import { VideoCall } from "../../../../../../../video/video-call";
import { VideoWhen } from "../../../../../../../video/video-when";

type Params = Promise<{ id: string }>;

/**
 * Rendez-vous en visio de ce professionnel, lu une fois par requête (titre de l'onglet et page). Celui d'un autre
 * professionnel, supprimé ou sur place : `null` (« introuvable », comme P6).
 */
const readVideoAppointment = cache(
  async (id: string): Promise<{ detail: ProAppointmentDetail; timeZone: string } | null> => {
    const { professional } = await requireReadyPro();
    try {
      const detail = await agendaScopeOf(professional).getProAppointment(id);
      return detail?.mode === "VIDEO" ? { detail, timeZone: professional.timeZone } : null;
    } catch (error) {
      unstable_rethrow(error);
      console.error("Écran C5 (professionnel) : lecture du rendez-vous impossible", {
        name: (error as Error | null)?.name,
      });
      throw error;
    }
  },
);

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  if (!isVideoVisible()) return {};
  const found = await readVideoAppointment((await params).id);
  if (!found) return {};
  const t = await getTranslations("video");
  return {
    title: t("pageTitle", { name: found.detail.displayName }),
    robots: { index: false, follow: false },
  };
}

/**
 * Entrée du professionnel dans la visio d'un rendez-vous (écran C5, ticket 022-c ; maquette, planches 3a à 3c),
 * ouverte depuis P6 (bouton « Rejoindre la visio » au ticket 022-d). Thème du professionnel, sans menu (une seule
 * chose à faire) : « Retour au rendez-vous » en haut. Jour et heures du Maroc, sans mention de fuseau (décision 26).
 * Interrupteur `VIDEO_VISIBLE` éteint (défaut) : « introuvable ». Trop tôt, terminé, annulé, navigateur qui ne
 * convient pas : page à part (ticket 022-e).
 */
export default async function ProVideoPage({ params }: { params: Params }) {
  if (!isVideoVisible()) notFound();
  const { id } = await params;
  const found = await readVideoAppointment(id);
  if (!found) notFound();

  const { detail, timeZone } = found;
  const locale = await requestLocale();
  const [tAgenda, labels, initialState] = await Promise.all([
    getTranslations("proAgenda"),
    buildVideoCallLabels("professional"),
    buildVideoInitialState({ appointment: detail, timeZone, locale, role: "professional" }),
  ]);
  // Rendez-vous sur place : déjà écarté par `readVideoAppointment` (« introuvable »).
  if (!initialState) notFound();
  const day = capitalizeFirst(formatAgendaDay(getCalendarDay(detail.startsAt, timeZone), locale));
  const range = tAgenda("timeRange", {
    start: formatTimeOfDay(detail.startsAt, timeZone, locale),
    end: formatTimeOfDay(detail.endsAt, timeZone, locale),
  });
  const backHref = proAppointmentPath(detail.id);

  return (
    <VideoCall
      entry={{ appointmentId: detail.id }}
      otherName={detail.displayName}
      header={
        <div className="border-b border-border bg-surface px-3 py-1 min-[56em]:px-8 min-[56em]:py-2">
          <a
            href={backHref}
            className="inline-flex min-h-12 items-center gap-1.5 px-1 font-semibold text-primary-text underline underline-offset-[3px]"
          >
            <BackIcon className="rtl:-scale-x-100" />
            {labels.back}
          </a>
        </div>
      }
      afterCallHeader={null}
      when={<VideoWhen day={day} time={range} timeLine={range} isTimeLineLtr={locale === "ar"} />}
      backHref={backHref}
      initialState={initialState}
      labels={labels}
    />
  );
}
