import { type AppointmentMode, calendarDateOf, formatTimeOfDay } from "@rdv/domain";
import { type AppLocale, formatDayTitle } from "@rdv/i18n";
import type { ReactNode } from "react";
import { CalendarIcon, ClockIcon, PinIcon, VideoIcon } from "../components/ui/icons";

/** Textes d'un créneau, déjà écrits par le serveur à l'heure du Maroc. */
export interface AppointmentSummaryTexts {
  /** Jour du Maroc en entier : « Mercredi 16 décembre » (jamais « demain »). */
  dayTitle: string;
  /** Heure seule, en gras : « 9 h 00 » / « 09:00 ». */
  time: string;
  /** Phrase `time.oneZone` complète : « 9 h 00 (heure du Maroc, GMT) ». */
  timeWithZone: string;
  mode: AppointmentMode;
  modeLabel: string;
}

/**
 * Textes d'un créneau, écrits sur le serveur dans le fuseau du professionnel (le Maroc, décision 25), sans jamais
 * lire celui du navigateur (CA7 quater).
 */
export function buildAppointmentSummaryTexts(input: {
  startsAt: Date;
  mode: AppointmentMode;
  timeZone: string;
  locale: AppLocale;
  oneZone: (time: string) => string;
  modeLabels: Record<AppointmentMode, string>;
}): AppointmentSummaryTexts {
  const { startsAt, mode, timeZone, locale } = input;
  const time = formatTimeOfDay(startsAt, timeZone, locale);
  return {
    dayTitle: formatDayTitle(calendarDateOf(startsAt, timeZone), locale),
    time,
    timeWithZone: input.oneZone(time),
    mode,
    modeLabel: input.modeLabels[mode],
  };
}

const LINE_CLASSES = "flex items-start gap-2.5 leading-snug";
const ICON_CLASSES = "mt-[0.1em] text-text-muted @max-[20em]:hidden";

/**
 * Lignes d'un créneau (cartes « Votre créneau » de C2 et « Votre rendez-vous » de C3, ticket 015) : jour, heure avec
 * « (heure du Maroc, GMT) », mode en mot et icône, et sous le mode une phrase facultative (C3). Les icônes sont
 * décoratives et masquées sous 20 em de large (police très grande, maquettes partie 8).
 */
export function AppointmentSummaryLines({
  texts,
  modeNote,
  isStruckThrough = false,
}: {
  texts: AppointmentSummaryTexts;
  modeNote?: ReactNode;
  /** Jour et heure barrés, restés lisibles (rendez-vous annulé, écran C4, ticket 021-e). */
  isStruckThrough?: boolean;
}) {
  const { dayTitle, time, timeWithZone, mode, modeLabel } = texts;
  const timeIndex = timeWithZone.indexOf(time);
  const strike = isStruckThrough ? "line-through decoration-text-muted" : "";
  return (
    <>
      <p className={LINE_CLASSES}>
        <CalendarIcon className={ICON_CLASSES} />
        <strong className={`font-semibold ${strike}`}>{dayTitle}</strong>
      </p>
      <p className={LINE_CLASSES}>
        <ClockIcon className={ICON_CLASSES} />
        {timeIndex < 0 ? (
          <span className={strike}>{timeWithZone}</span>
        ) : (
          <span className={strike}>
            {timeWithZone.slice(0, timeIndex)}
            <strong className="font-semibold">{time}</strong>
            {timeWithZone.slice(timeIndex + time.length)}
          </span>
        )}
      </p>
      <p className={LINE_CLASSES}>
        {mode === "VIDEO" ? <VideoIcon className={ICON_CLASSES} /> : <PinIcon className={ICON_CLASSES} />}
        <span>
          {modeNote ? <strong className="font-semibold">{modeLabel}</strong> : modeLabel}
          {modeNote ? <span className="block text-message text-text-muted">{modeNote}</span> : null}
        </span>
      </p>
    </>
  );
}
