import type { AgendaAppointment, ProfessionalScope } from "@rdv/db";
import {
  type AgendaView,
  type CalendarDay,
  type Locale,
  agendaStatusOf,
  computeWeekGridBounds,
  countAppointmentsByDay,
  formatAgendaDate,
  formatAgendaDay,
  formatGridHour,
  formatMonthListDay,
  formatMonthWeekdays,
  formatTimeOfDay,
  formatWeekdayHeader,
  getAgendaInstantRange,
  getCalendarDay,
  getDayMinutes,
  getMinBlockExtentMin,
  getMonthWeeks,
  getVideoJoinState,
  getWeekDays,
  isCancelledAgendaStatus,
  isNewAppointment,
  isMessageFailureShown,
  isPastAppointment,
  layoutWeekBlocks,
  sortAgendaAppointments,
} from "@rdv/domain";
import type {
  AgendaAppointmentItem,
  AgendaDayTime,
  AgendaMonthGrid,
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
  | "listActiveAppointmentStarts"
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
  /**
   * Interrupteur `VIDEO_VISIBLE` (ticket 022-d) : allumé, un rendez-vous en visio dont la fenêtre d'accès est ouverte
   * porte l'étiquette « Visio ouverte ». Éteint par défaut.
   */
  isVideoVisible?: boolean;
  /**
   * Interrupteur `REMINDERS_VISIBLE` (ticket 021-f) : allumé, un rendez-vous à venir et non annulé dont un message
   * est en échec porte l'étiquette « Message en échec ». Éteint par défaut.
   */
  isRemindersVisible?: boolean;
}

/**
 * Données de l'agenda pour une période (ticket 016-a ; ADR 008, point 4) : seule fonction qui les prépare, pour la
 * page et pour la route de l'agenda. Le serveur calcule et écrit toutes les heures dans le fuseau du professionnel
 * (ADR 006) ; le navigateur n'a plus qu'à les afficher.
 */
export async function loadAgenda(input: LoadAgendaInput): Promise<AgendaPayload> {
  const {
    scope,
    timeZone,
    locale,
    view,
    day,
    since,
    now,
    isVideoVisible = false,
    isRemindersVisible = false,
  } = input;
  const range = getAgendaInstantRange(view, day, timeZone);
  const today = getCalendarDay(now, timeZone);
  const startOfToday = getAgendaInstantRange("day", today, timeZone).from;
  // « Prochain rendez-vous » : après la fin de la période ET après maintenant, jamais un rendez-vous passé (S-037).
  const nextAfter = new Date(Math.max(range.to.getTime(), now.getTime()));

  // Mois : seulement les heures de début des rendez-vous non annulés (nombres par jour), jamais les noms (ADR 008).
  const isMonth = view === "month";
  const [appointments, monthStarts, hasUpcoming, next, newOnes, availabilities] = await Promise.all([
    isMonth ? Promise.resolve([]) : scope.listAgendaAppointments(range),
    isMonth ? scope.listActiveAppointmentStarts(range) : Promise.resolve([]),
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
      isVideoOpen: isVideoVisible && getVideoJoinState(appointment, now)?.kind === "OPEN",
      isMessageFailed: isRemindersVisible && isMessageFailureShown(appointment, now),
    };
  });

  return {
    view,
    date: formatAgendaDate(day),
    today: formatAgendaDate(today),
    dayLabel: formatAgendaDay(day, locale),
    activeCount: isMonth
      ? monthStarts.length
      : appointments.filter((appointment) => appointment.status !== "CANCELLED").length,
    appointments: items,
    week: view === "week" ? buildWeekGrid({ day, locale, items, availabilities }) : null,
    month: isMonth
      ? buildMonthGrid({
          day,
          locale,
          counts: countAppointmentsByDay(monthStarts, timeZone),
          newInPeriod: newOnes.filter(isInPeriod).map((appointment): AgendaNotice => ({
            id: appointment.id,
            name: appointment.displayName,
            ...dayTimeOf(appointment.startsAt),
          })),
        })
      : null,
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

/**
 * Affichage Mois (ticket 016-c, CA2 et CA3 ; ADR 008, point 4) : en-têtes des sept colonnes, semaines de la grille
 * et, pour chaque jour du mois, le nombre de rendez-vous non annulés (passés compris), regroupés par jour dans le
 * fuseau du professionnel.
 */
function buildMonthGrid(input: {
  day: CalendarDay;
  locale: Locale;
  counts: ReadonlyMap<CalendarDay, number>;
  newInPeriod: AgendaNotice[];
}): AgendaMonthGrid {
  const { day, locale, counts, newInPeriod } = input;
  return {
    weekdays: formatMonthWeekdays(locale),
    weeks: getMonthWeeks(day).map((week) =>
      week.map((cell) =>
        cell === null
          ? null
          : {
              date: formatAgendaDate(cell),
              dayNumber: String(new Date(cell).getUTCDate()),
              dayLabel: formatAgendaDay(cell, locale),
              listLabel: formatMonthListDay(cell, locale),
              count: counts.get(cell) ?? 0,
            },
      ),
    ),
    newInPeriod,
  };
}
