import type { AppointmentMode } from "../appointments/appointment-status";
import type { FreeSlot } from "../slots/free-slots";
import { BOOKING_HORIZON_DAYS } from "../slots/slot-settings";
import { DAY_MS, MINUTE_MS, getCalendarDay } from "../slots/zoned-time";
import { getUtcOffsetMinutes } from "../time/time-zone";

/**
 * Écran C1 « Choisir un créneau » (ticket 014) : ce que la page montre, calculé sur le serveur à partir des
 * créneaux libres (ticket 003). Bande de jours, jour choisi, heures du jour rangées par moment de la journée.
 * Tout est dans le fuseau du professionnel (le Maroc, décision 25) ; le navigateur ne recalcule rien.
 */

/** Moment de la journée sous lequel une heure est rangée (maquette C1, partie 5). */
export type DayPeriod = "MORNING" | "AFTERNOON" | "EVENING";

/** Ordre d'affichage des moments de la journée. */
export const DAY_PERIODS: readonly DayPeriod[] = ["MORNING", "AFTERNOON", "EVENING"];

/** Après-midi à partir de 12 h, soir à partir de 18 h (heure du professionnel). */
const AFTERNOON_START_MIN = 12 * 60;
const EVENING_START_MIN = 18 * 60;

/** Fuseaux du Maroc : seuls ceux-là font écrire « Heures du Maroc (GMT) » (ticket 014, CA10). */
export const MOROCCO_TIME_ZONES: readonly string[] = ["Africa/Casablanca", "Africa/El_Aaiun"];

/** Le fuseau du professionnel est-il celui du Maroc ? */
export function isMoroccoTimeZone(timeZone: string): boolean {
  return MOROCCO_TIME_ZONES.includes(timeZone);
}

/** Date du calendrier, sans heure. */
export interface CalendarDate {
  /** « AAAA-MM-JJ », sert aussi dans l'adresse (`?jour=`). */
  isoDate: string;
  year: number;
  /** 1 = janvier … 12 = décembre. */
  month: number;
  dayOfMonth: number;
  /** 0 = dimanche … 6 = samedi. */
  weekday: number;
}

/** Un jour de la bande. */
export interface PickerDay extends CalendarDate {
  /** Nombre d'heures libres ce jour-là ; 0 : le jour n'est pas cliquable. */
  freeSlotCount: number;
}

/** Une heure proposée. */
export interface PickerSlot {
  startsAt: Date;
  mode: AppointmentMode;
  /** Minutes depuis minuit, heure du professionnel (pour l'affichage et le rangement). */
  minutesOfDay: number;
}

export interface PickerPeriod {
  period: DayPeriod;
  slots: PickerSlot[];
}

export interface SlotPicker {
  /** D'aujourd'hui au dernier jour de l'horizon, dans le calendrier du professionnel. */
  days: PickerDay[];
  /**
   * Jour choisi : celui demandé s'il est dans la bande, sinon le premier qui a une heure libre ;
   * `null` s'il n'y a aucune heure libre du tout (l'écran le dit, sans bande ni heure).
   */
  selectedDay: PickerDay | null;
  /** Heures du jour choisi, par moment de la journée ; les moments vides n'apparaissent pas. */
  periods: PickerPeriod[];
}

export interface SlotPickerInput {
  /** Créneaux libres (`computeFreeSlots`), triés ou non. */
  freeSlots: readonly FreeSlot[];
  /** Fuseau IANA du professionnel. */
  timeZone: string;
  now: Date;
  /** Horizon en jours ; par défaut `BOOKING_HORIZON_DAYS`, comme `computeFreeSlots`. */
  horizonDays?: number;
  /** Jour demandé par l'adresse (`?jour=AAAA-MM-JJ`), déjà lu par `parseDateParam`, ou `null`. */
  requestedDate?: string | null;
}

function pad(value: number, length = 2): string {
  return String(value).padStart(length, "0");
}

/** Date du calendrier d'un jour représenté par son minuit UTC (voir `CalendarDay`). */
function toCalendarDate(dayMs: number): CalendarDate {
  const date = new Date(dayMs);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const dayOfMonth = date.getUTCDate();
  return {
    isoDate: `${pad(year, 4)}-${pad(month)}-${pad(dayOfMonth)}`,
    year,
    month,
    dayOfMonth,
    weekday: date.getUTCDay(),
  };
}

/** Moment de la journée d'une heure (minutes depuis minuit). */
export function periodOf(minutesOfDay: number): DayPeriod {
  if (minutesOfDay < AFTERNOON_START_MIN) return "MORNING";
  if (minutesOfDay < EVENING_START_MIN) return "AFTERNOON";
  return "EVENING";
}

/**
 * Prépare l'écran C1 (ticket 014, CA1 ter, CA2, CA5 bis) :
 * - la bande va d'aujourd'hui (date du professionnel, donc du Maroc) au jour de `now + horizonDays` ;
 * - le jour choisi est le jour demandé s'il est dans la bande (retour de C2 : le même jour, même s'il n'a plus
 *   d'heure libre), sinon le premier jour qui a au moins une heure libre ;
 * - les heures du jour choisi sont rangées en matin (avant 12 h), après-midi (12 h à 18 h) et soir (18 h et après).
 */
export function buildSlotPicker(input: SlotPickerInput): SlotPicker {
  const { freeSlots, timeZone, now, horizonDays = BOOKING_HORIZON_DAYS, requestedDate = null } = input;
  const firstDayMs = getCalendarDay(now, timeZone);
  const lastDayMs = getCalendarDay(new Date(now.getTime() + horizonDays * DAY_MS), timeZone);

  const slotsByDay = new Map<number, PickerSlot[]>();
  for (const slot of freeSlots) {
    const dayMs = getCalendarDay(slot.startsAt, timeZone);
    const wallClockMs = slot.startsAt.getTime() + getUtcOffsetMinutes(timeZone, slot.startsAt) * MINUTE_MS;
    const minutesOfDay = Math.round((wallClockMs - dayMs) / MINUTE_MS);
    const list = slotsByDay.get(dayMs) ?? [];
    list.push({ startsAt: slot.startsAt, mode: slot.mode, minutesOfDay });
    slotsByDay.set(dayMs, list);
  }

  const days: PickerDay[] = [];
  for (let dayMs = firstDayMs; dayMs <= lastDayMs; dayMs += DAY_MS) {
    days.push({ ...toCalendarDate(dayMs), freeSlotCount: slotsByDay.get(dayMs)?.length ?? 0 });
  }

  const hasFreeSlot = days.some((day) => day.freeSlotCount > 0);
  const requested = requestedDate ? days.find((day) => day.isoDate === requestedDate) : undefined;
  const selectedDay = hasFreeSlot ? (requested ?? days.find((day) => day.freeSlotCount > 0) ?? null) : null;
  if (!selectedDay) {
    return { days, selectedDay: null, periods: [] };
  }

  const selectedIndex = days.indexOf(selectedDay);
  const selectedSlots = [...(slotsByDay.get(firstDayMs + selectedIndex * DAY_MS) ?? [])].sort(
    (a, b) => a.startsAt.getTime() - b.startsAt.getTime(),
  );
  const periods = DAY_PERIODS.map((period) => ({
    period,
    slots: selectedSlots.filter((slot) => periodOf(slot.minutesOfDay) === period),
  })).filter((group) => group.slots.length > 0);
  return { days, selectedDay, periods };
}

/**
 * Date du calendrier d'un instant dans un fuseau (ticket 015 : jour du rendez-vous écrit en entier sur C2 et C3,
 * retour vers C1 sur le jour du créneau). « 2026-12-16T09:00Z » à Casablanca → mercredi 16 décembre 2026.
 */
export function calendarDateOf(instant: Date, timeZone: string): CalendarDate {
  return toCalendarDate(getCalendarDay(instant, timeZone));
}
