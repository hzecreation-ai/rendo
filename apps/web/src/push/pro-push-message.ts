import { type Locale, calendarDateOf, formatTimeOfDay } from "@rdv/domain";
import { type ProPushEvent, buildProPushText } from "@rdv/i18n";
import { type PushMessage, pushTopicOf } from "@rdv/integrations";
import { proAppointmentPath } from "../pro-appointment/pro-appointment-flow";

/**
 * Contenu d'une notification au professionnel (ticket 024, CA5 ; ADR 009) : titre selon l'événement, ligne
 * `{client} · {when}` avec la date entière, dans la langue et le fuseau du professionnel (heure du Maroc, sans
 * mention : décision 26), adresse de P6, étiquette = identifiant du rendez-vous. Rien d'autre : ni numéro, ni
 * identifiant de client, ni mode, ni métier (ils ne sont pas des entrées de cette fonction).
 */
export interface ProPushContent {
  appointmentId: string;
  bookedName: string;
  startsAt: Date;
  timeZone: string;
  locale: Locale;
}

export function buildProPushMessage(
  event: ProPushEvent,
  content: ProPushContent,
): { message: PushMessage; topic: string } {
  const text = buildProPushText(content.locale, event, {
    clientName: content.bookedName,
    date: calendarDateOf(content.startsAt, content.timeZone),
    time: formatTimeOfDay(content.startsAt, content.timeZone, content.locale),
  });
  return {
    message: {
      title: text.title,
      body: text.body,
      url: proAppointmentPath(content.appointmentId),
      tag: content.appointmentId,
      lang: content.locale,
    },
    topic: pushTopicOf(content.appointmentId),
  };
}
