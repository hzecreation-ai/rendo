import type { AgendaAppointment, ProfessionalScope } from "@rdv/db";
import {
  type AgendaView,
  type CalendarDay,
  type Locale,
  agendaStatusOf,
  computeWeekGridBounds,
  formatAgendaDate,
  formatAgendaDay,
  formatGridHour,
  formatTimeOfDay,
  formatWeekdayHeader,
  getAgendaInstantRange,
  getCalendarDay,
  getDayMinutes,
  getMinBlockExtentMin,
  getWeekDays,
  isCancelledAgendaStatus,
  isNewAppointment,
  isPastAppointment,
  layoutWeekBlocks,
  sortAgendaAppointments,
} from "@rdv/domain";
import type {
  AgendaAppointmentItem,
  AgendaDayTime,
  AgendaNotice,
  AgendaPayload,
  AgendaWeekGrid,
} from "../../agenda/agenda-payload";

/** Nombre maximal de nouveaux rendez-vous hors période lus à chaque mise à jour (ADR 008, point 4). */
const NEW_ELSEWHERE_LIMIT = 20;

/** Lectures de l'agenda, toutes par la couche d'accès du professionnel connecté (ticket 002). */
export type AgendaScope = Pick<
  ProfessionalScope,
  | "listAgendaAppointments"
  | "hasActiveAppointmentFrom"
  | "findNextActiveAppointment"
  | "listNewActiveAppointments"
  | "listWeeklyAvailabilities"
>;

export interface LoadAgendaInput {
  scope: AgendaScope;
  /** Fuseau du professionnel (`Professional.timeZone`), jamais en dur. */
  timeZone: string;
  locale: Locale;
  view: AgendaView;
  day: CalendarDay;
  /** Ouverture de l'agenda (déjà bornée, `boundAgendaSince`). */
  since: Date;
  now: Date;
}

/**
 * Données de l'agenda pour une période (ticket 016-a ; ADR 008, point 4) : seule fonction qui les prépare, pour la
 * page et pour la route de l'agenda. Le serveur calcule et écrit toutes les heures dans le fuseau du professionnel
 * (ADR 006) ; le navigateur n'a plus qu'à les afficher.
 */
export async function loadAgenda(input: LoadAgendaInput): Promise<AgendaPayload> {
  const { scope, timeZone, locale, view, day, since, now } = input;
  const range = getAgendaInstantRange(view, day, timeZone);
  const today = getCalendarDay(now, timeZone);
  const startOfToday = getAgendaInstantRange("day", today, timeZone).from;
  // « Prochain rendez-vous » : après la fin de la période ET après maintenant, jamais un rendez-vous passé (S-037).
  const nextAfter = new Date(Math.max(range.to.getTime(), now.getTime()));

  const [appointments, hasUpcoming, next, newOnes, availabilities] = await Promise.all([
    scope.listAgendaAppointments(range),
    scope.hasActiveAppointmentFrom(startOfToday),
    scope.findNextActiveAppointment(nextAfter),
    scope.listNewActiveAppointments({ createdAfter: since, startsFrom: now, take: NEW_ELSEWHERE_LIMIT }),
    scope.listWeeklyAvailabilities(),
  ]);

  const dayTimeOf = (startsAt: Date): AgendaDayTime => {
    const startDay = getCalendarDay(startsAt, timeZone);
    return {
      date: formatAgendaDate(startDay),
      dayLabel: formatAgendaDay(startDay, locale),
      time: formatTimeOfDay(startsAt, timeZone, locale),
    };
  };
  const isInPeriod = (appointment: AgendaAppointment) =>
    appointment.startsAt >= range.from && appointment.startsAt < range.to;

  const items = sortAgendaAppointments(appointments).map((appointment): AgendaAppointmentItem => {
    const startDay = getCalendarDay(appointment.startsAt, timeZone);
    return {
      id: appointment.id,
      date: formatAgendaDate(startDay),
      dayLabel: formatAgendaDay(startDay, locale),
      startTime: formatTimeOfDay(appointment.startsAt, timeZone, locale),
      endTime: formatTimeOfDay(appointment.endsAt, timeZone, locale),
      ...getDayMinutes(appointment, timeZone),
      name: appointment.displayName,
      mode: appointment.mode,
      status: agendaStatusOf(appointment.status, appointment.cancelledBy),
      isPast: isPastAppointment(appointment, now),
      isNew: isNewAppointment(appointment, since),
    };
  });

  return {
    view,
    date: formatAgendaDate(day),
    today: formatAgendaDate(today),
    dayLabel: formatAgendaDay(day, locale),
    activeCount: appointments.filter((appointment) => appointment.status !== "CANCELLED").length,
    appointments: items,
    week: view === "week" ? buildWeekGrid({ day, locale, items, availabilities }) : null,
    isAgendaEmpty: !hasUpcoming,
    hasSlots: availabilities.length > 0,
    nextAppointment: next ? dayTimeOf(next.startsAt) : null,
    newElsewhere: newOnes
      .filter((appointment) => !isInPeriod(appointment))
      .map((appointment): AgendaNotice => ({
        id: appointment.id,
        name: appointment.displayName,
        ...dayTimeOf(appointment.startsAt),
      })),
    since: since.toISOString(),
    updatedAt: formatTimeOfDay(now, timeZone, locale),
  };
}

/**
 * Grille de l'affichage Semaine (ticket 016-b, CA3 et CA5 ; ADR 008, point 4) : bornes (plages de toute la semaine
 * type et rendez-vous de la semaine, annulés compris), heures de la colonne des heures, en-têtes des sept jours, et
 * colonne de chaque bloc parmi ceux qui se chevauchent le même jour.
 */
function buildWeekGrid(input: {
  day: CalendarDay;
  locale: Locale;
  items: readonly AgendaAppointmentItem[];
  availabilities: readonly { startLocal: string; endLocal: string }[];
}): AgendaWeekGrid {
  const { day, locale, items, availabilities } = input;
  const bounds = computeWeekGridBounds({ availabilities, appointments: items });
  const minExtentMin = getMinBlockExtentMin(bounds.hourHeightEm);
  const days = getWeekDays(day).map((weekDay) => ({
    date: formatAgendaDate(weekDay),
    dayLabel: formatAgendaDay(weekDay, locale),
    ...formatWeekdayHeader(weekDay, locale),
  }));
  const columns: AgendaWeekGrid["columns"] = {};
  for (const weekDay of days) {
    const placements = layoutWeekBlocks(
      items
        .filter((item) => item.date === weekDay.date)
        .map((item) => ({
          id: item.id,
          startMinute: item.startMinute,
          endMinute: item.endMinute,
          isCancelled: isCancelledAgendaStatus(item.status),
        })),
      minExtentMin,
    );
    for (const { id, column, columnCount } of placements) columns[id] = { column, columnCount };
  }
  const hours: string[] = [];
  for (let minute = bounds.startMinute; minute < bounds.endMinute; minute += 60) {
    hours.push(formatGridHour(minute, locale));
  }
  return { ...bounds, hours, days, columns };
}
