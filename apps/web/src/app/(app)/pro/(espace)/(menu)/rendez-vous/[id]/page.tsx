import {
  agendaStatusOf,
  buildAgendaHref,
  capitalizeFirst,
  formatAgendaDay,
  formatTimeOfDay,
  getCalendarDay,
} from "@rdv/domain";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { agendaScopeOf, requestLocale } from "../../../../../../../server/agenda/agenda-request-context";
import { areAgendaViewsVisible } from "../../../../../../../server/feature-flags";
import { requireReadyPro } from "../../../../../../../server/pro-guard";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proAgenda");
  return { title: `${t("title")} · Rendo` };
}

const STATUS_KEYS = {
  BOOKED: "booked",
  CONFIRMED: "confirmed",
  CANCELLED_BY_CLIENT: "cancelledByClient",
  CANCELLED_BY_PRO: "cancelledByPro",
} as const;

/**
 * Écran d'un rendez-vous, **provisoire** (ticket 016-a, CA1) : les lignes de l'agenda y mènent tant que l'écran P6
 * du ticket 018 n'existe pas, qui le remplacera à la même adresse. Il redit la ligne (nom, jour, heure, mode,
 * statut) avec les textes de l'agenda, et ramène à ce jour. Un rendez-vous d'un autre professionnel, ou inconnu :
 * « introuvable », sans rien révéler.
 */
export default async function ProvisionalAppointmentPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { professional }, locale, t, tMode] = await Promise.all([
    params,
    requireReadyPro(),
    requestLocale(),
    getTranslations("proAgenda"),
    getTranslations("proSlots.mode"),
  ]);
  const appointment = await agendaScopeOf(professional).getAgendaAppointment(id);
  if (!appointment) notFound();

  const day = getCalendarDay(appointment.startsAt, professional.timeZone);
  const status = agendaStatusOf(appointment.status, appointment.cancelledBy);
  const time = (instant: Date) => formatTimeOfDay(instant, professional.timeZone, locale);
  return (
    <>
      <h1 className="font-heading text-title leading-tight font-semibold [overflow-wrap:anywhere]">
        <bdi>{appointment.displayName}</bdi>
      </h1>
      <p className="font-semibold">
        {capitalizeFirst(formatAgendaDay(day, locale))}
        {" · "}
        <bdi dir={locale === "ar" ? "ltr" : undefined}>
          {t("timeRange", { start: time(appointment.startsAt), end: time(appointment.endsAt) })}
        </bdi>
      </p>
      <p className="text-text-muted">
        {tMode(appointment.mode === "VIDEO" ? "video" : "inPerson")} · {t(`status.${STATUS_KEYS[status]}`)}
      </p>
      <a
        href={buildAgendaHref({ view: "day", day, viewsVisible: areAgendaViewsVisible() })}
        className="-ms-1 inline-flex min-h-12 items-center self-start px-1 font-semibold text-primary-text underline underline-offset-[3px]"
      >
        {t("showDay")}
      </a>
    </>
  );
}
