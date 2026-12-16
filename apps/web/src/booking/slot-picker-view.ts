import {
  type AppointmentMode,
  type DayPeriod,
  formatTimeOfDay,
  type PickerDay,
  type SlotPicker,
} from "@rdv/domain";
import {
  type AppLocale,
  formatDayName,
  formatDayTitle,
  formatMonthYear,
  formatWeekdayShort,
} from "@rdv/i18n";
import { bookingDayPath, bookingSlotPath } from "./booking-paths";

/**
 * Textes prêts à afficher de l'écran C1 (ticket 014), préparés sur le serveur : le navigateur reçoit des textes
 * déjà écrits à l'heure du Maroc et ne recalcule rien (CA2, CA3).
 */

/** Séparateur lu entre deux morceaux d'un nom (« 9 h 00, visio » / « 09:00، فيديو ») : ponctuation, pas un texte. */
export const SPOKEN_SEPARATOR: Record<AppLocale, string> = { fr: ", ", ar: "، " };

/** Un jour de la bande. */
export interface DayView {
  isoDate: string;
  /** Adresse de C1 sur ce jour ; `null` : aucun créneau libre, la case n'est pas un lien. */
  href: string | null;
  isSelected: boolean;
  /** « mer. » / « أربعاء ». */
  shortName: string;
  /** « 16 ». */
  dayOfMonth: string;
  /** Nom lu : « mercredi 16 décembre », suivi de « , aucun créneau libre » pour un jour sans heure. */
  spokenName: string;
  /** Titre du jour : « Mercredi 16 décembre ». */
  title: string;
  /** Mois affiché au-dessus de la bande quand ce jour est choisi : « Décembre 2026 ». */
  monthYear: string;
  /** Annonce lue quand ce jour est choisi avec JavaScript (`booking.chooseSlot.dayAnnounce`). */
  announcement: string;
}

/** Une heure : un lien vers C2. */
export interface SlotView {
  href: string;
  /** « 9 h 00 » / « 09:00 », heure du professionnel. */
  time: string;
  mode: AppointmentMode;
  modeLabel: string;
  /** Nom lu du lien : « 9 h 00, Visio » / « 09:00، فيديو ». */
  spokenName: string;
}

export interface PeriodView {
  period: DayPeriod;
  label: string;
  slots: SlotView[];
}

export interface SlotPickerView {
  days: DayView[];
  selectedDay: DayView;
  periods: PeriodView[];
}

/** Textes traduits dont la vue a besoin (clés `booking.chooseSlot.*`). */
export interface SlotPickerTexts {
  period: Record<DayPeriod, string>;
  mode: Record<AppointmentMode, string>;
  dayUnavailable: string;
  dayAnnounce: (day: string, count: number) => string;
}

export interface SlotPickerViewInput {
  picker: SlotPicker;
  slug: string;
  /** Fuseau du professionnel : celui de l'affichage des heures. */
  timeZone: string;
  locale: AppLocale;
  texts: SlotPickerTexts;
}

function toDayView(day: PickerDay, input: SlotPickerViewInput): DayView {
  const { locale, slug, texts, picker } = input;
  const name = formatDayName(day, locale);
  const isAvailable = day.freeSlotCount > 0;
  return {
    isoDate: day.isoDate,
    href: isAvailable ? bookingDayPath(slug, day.isoDate) : null,
    isSelected: picker.selectedDay?.isoDate === day.isoDate,
    shortName: formatWeekdayShort(day, locale),
    dayOfMonth: String(day.dayOfMonth),
    spokenName: isAvailable ? name : `${name}${SPOKEN_SEPARATOR[locale]}${texts.dayUnavailable}`,
    title: formatDayTitle(day, locale),
    monthYear: formatMonthYear(day, locale),
    announcement: texts.dayAnnounce(formatDayTitle(day, locale), day.freeSlotCount),
  };
}

/** Vue de C1, ou `null` s'il n'y a aucun jour choisi (aucune heure libre : l'écran le dit autrement, CA5). */
export function buildSlotPickerView(input: SlotPickerViewInput): SlotPickerView | null {
  const { picker, slug, timeZone, locale, texts } = input;
  const days = picker.days.map((day) => toDayView(day, input));
  const selectedDay = days.find((day) => day.isSelected);
  if (!selectedDay) return null;
  const periods = picker.periods.map((group) => ({
    period: group.period,
    label: texts.period[group.period],
    slots: group.slots.map((slot) => {
      const time = formatTimeOfDay(slot.startsAt, timeZone, locale);
      const modeLabel = texts.mode[slot.mode];
      return {
        href: bookingSlotPath(slug, slot.startsAt),
        time,
        mode: slot.mode,
        modeLabel,
        spokenName: `${time}${SPOKEN_SEPARATOR[locale]}${modeLabel}`,
      };
    }),
  }));
  return { days, selectedDay, periods };
}
