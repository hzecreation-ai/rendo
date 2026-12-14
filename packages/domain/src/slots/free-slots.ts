import type { AppointmentMode, AppointmentStatus } from "../appointments/appointment-status";
import { BOOKING_HORIZON_DAYS, MIN_BOOKING_NOTICE_MIN } from "./slot-settings";
import {
  DAY_MS,
  MINUTE_MS,
  getCalendarDay,
  getWeekday,
  parseLocalTime,
  zonedWallTimeToInstant,
} from "./zoned-time";

/** Plage hebdomadaire du professionnel, en heure locale de son fuseau (`WeeklyAvailability`, partie 5.2). */
export interface WeeklyAvailabilityRange {
  /** 0 = dimanche … 6 = samedi. */
  weekday: number;
  /** « HH:MM », heure locale du professionnel. */
  startLocal: string;
  /** « HH:MM » ; « 24:00 » ou « 00:00 » = minuit à la fin du jour. */
  endLocal: string;
  /** Visio ou sur place pour cette plage, recopié sur chaque créneau libre (décision du porteur 20.4). */
  mode: AppointmentMode;
}

/** Rendez-vous déjà pris (seuls les instants et le statut comptent ici). */
export interface ExistingAppointment {
  startsAt: Date;
  endsAt: Date;
  /** Statut du rendez-vous (ticket 004) ; seul `CANCELLED` libère le créneau. */
  status: AppointmentStatus;
}

/** Créneau libre, en instants UTC, avec le mode de sa plage. */
export interface FreeSlot {
  startsAt: Date;
  endsAt: Date;
  mode: AppointmentMode;
}

export interface FreeSlotsInput {
  /** Fuseau IANA du professionnel (ex. `Africa/Casablanca`). */
  timeZone: string;
  /** Durée d'un rendez-vous, en minutes entières, au moins 1. */
  durationMin: number;
  weeklyAvailability: readonly WeeklyAvailabilityRange[];
  appointments: readonly ExistingAppointment[];
  /** Instant présent (passé en paramètre pour que le calcul reste une fonction pure). */
  now: Date;
  /** Délai minimal avant le début d'un créneau ; par défaut `MIN_BOOKING_NOTICE_MIN`. */
  minNoticeMin?: number;
  /** Horizon en jours à partir de `now` ; par défaut `BOOKING_HORIZON_DAYS`. */
  horizonDays?: number;
}

const CANCELLED_STATUS: AppointmentStatus = "CANCELLED";

function assertWholeNumber(name: string, value: number, minimum: number): void {
  if (!Number.isInteger(value) || value < minimum) {
    throw new RangeError(
      `${name} doit être un nombre entier supérieur ou égal à ${minimum} (reçu : ${value})`,
    );
  }
}

/**
 * Calcule les créneaux libres d'un professionnel (architecture, partie 6.1 ; ADR 006).
 *
 * Chaque plage hebdomadaire est placée sur chaque jour concerné, dans le fuseau du professionnel, puis
 * convertie en instants UTC et découpée selon la durée, depuis le début de la plage ; un créneau doit
 * finir au plus tard à la fin de la plage. Sont retirés : les créneaux qui chevauchent un rendez-vous non
 * annulé, ceux qui commencent avant `now + minNoticeMin`, et ceux qui commencent après `now + horizonDays`
 * (un créneau qui commence exactement à l'une de ces deux limites est gardé).
 *
 * Un jour de changement d'heure, la plage est découpée en durée réelle : une plage de 1 h à 5 h le jour du
 * passage à l'heure d'été ne dure que 3 heures et donne 3 créneaux d'une heure (1 h, 3 h, 4 h).
 *
 * Résultat trié par début ; deux créneaux au même début (plages qui se chevauchent, ce qui ne devrait pas
 * arriver) ne sont rendus qu'une fois, avec le mode de la première plage.
 * Lève une `RangeError` si un paramètre est invalide (durée, délai, horizon, jour, heure, fuseau).
 */
export function computeFreeSlots(input: FreeSlotsInput): FreeSlot[] {
  const {
    timeZone,
    durationMin,
    weeklyAvailability,
    appointments,
    now,
    minNoticeMin = MIN_BOOKING_NOTICE_MIN,
    horizonDays = BOOKING_HORIZON_DAYS,
  } = input;
  assertWholeNumber("La durée", durationMin, 1);
  assertWholeNumber("Le délai minimal", minNoticeMin, 0);
  assertWholeNumber("L'horizon", horizonDays, 0);

  const ranges = weeklyAvailability.map((range) => {
    assertWholeNumber("Le jour de la semaine", range.weekday, 0);
    if (range.weekday > 6) {
      throw new RangeError(`Le jour de la semaine doit aller de 0 à 6 (reçu : ${range.weekday})`);
    }
    const startMin = parseLocalTime(range.startLocal);
    const endMin = parseLocalTime(range.endLocal);
    // « 00:00 » en fin de plage veut dire minuit à la fin du jour (une plage ne passe pas minuit).
    return { weekday: range.weekday, startMin, endMin: endMin === 0 ? 24 * 60 : endMin, mode: range.mode };
  });

  const durationMs = durationMin * MINUTE_MS;
  const earliestStartMs = now.getTime() + minNoticeMin * MINUTE_MS;
  const latestStartMs = now.getTime() + horizonDays * DAY_MS;
  const busyAppointments = appointments.filter((appointment) => appointment.status !== CANCELLED_STATUS);
  const isBusy = (startMs: number, endMs: number): boolean =>
    busyAppointments.some(
      (appointment) => appointment.startsAt.getTime() < endMs && startMs < appointment.endsAt.getTime(),
    );

  const slotsByStart = new Map<number, FreeSlot>();
  // Une plage finit au plus tard à minuit : aucune plage d'un jour passé ne peut donner un créneau à venir.
  const firstDay = getCalendarDay(now, timeZone);
  const lastDay = getCalendarDay(new Date(latestStartMs), timeZone);
  for (let day = firstDay; day <= lastDay; day += DAY_MS) {
    const weekday = getWeekday(day);
    for (const range of ranges) {
      if (range.weekday !== weekday) {
        continue;
      }
      const rangeStartMs = zonedWallTimeToInstant(day, range.startMin, timeZone).getTime();
      const rangeEndMs = zonedWallTimeToInstant(day, range.endMin, timeZone).getTime();
      for (let startMs = rangeStartMs; startMs + durationMs <= rangeEndMs; startMs += durationMs) {
        const endMs = startMs + durationMs;
        if (
          startMs < earliestStartMs ||
          startMs > latestStartMs ||
          slotsByStart.has(startMs) ||
          isBusy(startMs, endMs)
        ) {
          continue;
        }
        slotsByStart.set(startMs, { startsAt: new Date(startMs), endsAt: new Date(endMs), mode: range.mode });
      }
    }
  }
  return [...slotsByStart.values()].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}
