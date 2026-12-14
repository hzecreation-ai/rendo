import { getUtcOffsetMinutes } from "../time/time-zone";
import { resolveClientTimeZone } from "./client-time-zone";
import { DAY_MS, MINUTE_MS, getCalendarDay } from "./zoned-time";

/** Langues de l'interface (décision du 2026-12-14). */
export type DisplayLocale = "fr" | "ar";

/** Espace insécable : « 18 h 00 » ne doit jamais être coupé en fin de ligne. */
const NO_BREAK_SPACE = " ";

/** Langue passée à `Intl` : arabe du Maroc avec chiffres occidentaux (`docs/design/principes.md`, partie 5). */
const INTL_LOCALES: Record<DisplayLocale, string> = { fr: "fr", ar: "ar-MA-u-nu-latn" };

/** Heure et nom de fuseau dans un fuseau donné. */
export interface ZonedTimeText {
  /** Fuseau IANA utilisé. */
  timeZone: string;
  /** Heure sur 24 heures : « 18 h 00 » en français, « 18:00 » en arabe. */
  time: string;
  /**
   * Nom court du fuseau, tiré de la base de langues de `Intl` (CLDR) : « heure : France », « توقيت فرنسا ».
   * Proposé au PO pour la clé `time.twoZones` ; il peut lui préférer ses propres textes.
   */
  zoneLabel: string;
}

/** Ce qu'il faut afficher au client pour un instant (ticket 003, CA3 ; ADR 006). */
export interface ClientTimeDisplay {
  /** Heure dans le fuseau du client (celui du professionnel si le fuseau du client est inconnu). */
  client: ZonedTimeText;
  /**
   * Heure du professionnel, présente seulement si elle diffère de celle du client à cet instant
   * (sinon `null` : une seule heure à afficher).
   */
  professional: (ZonedTimeText & { dayOffset: number }) | null;
}

/**
 * Heure d'un instant dans un fuseau, sur 24 heures, sans dépendre des réglages du navigateur :
 * « 9 h 05 » en français (espaces insécables), « 09:05 » en arabe, chiffres occidentaux dans les deux langues.
 */
export function formatTimeOfDay(instant: Date, timeZone: string, locale: DisplayLocale): string {
  const wallClockMs = instant.getTime() + getUtcOffsetMinutes(timeZone, instant) * MINUTE_MS;
  const minutesOfDay = Math.floor((wallClockMs - Math.floor(wallClockMs / DAY_MS) * DAY_MS) / MINUTE_MS);
  const hours = Math.floor(minutesOfDay / 60);
  const minutes = String(minutesOfDay % 60).padStart(2, "0");
  if (locale === "ar") {
    return `${String(hours).padStart(2, "0")}:${minutes}`;
  }
  return `${hours}${NO_BREAK_SPACE}h${NO_BREAK_SPACE}${minutes}`;
}

/** Nom court d'un fuseau dans la langue de l'interface (« heure : France », « توقيت المغرب »). */
export function formatTimeZoneLabel(instant: Date, timeZone: string, locale: DisplayLocale): string {
  const part = new Intl.DateTimeFormat(INTL_LOCALES[locale], { timeZone, timeZoneName: "shortGeneric" })
    .formatToParts(instant)
    .find((candidate) => candidate.type === "timeZoneName");
  return part?.value ?? timeZone;
}

function toZonedTimeText(instant: Date, timeZone: string, locale: DisplayLocale): ZonedTimeText {
  return {
    timeZone,
    time: formatTimeOfDay(instant, timeZone, locale),
    zoneLabel: formatTimeZoneLabel(instant, timeZone, locale),
  };
}

/**
 * Prépare, côté serveur, l'heure d'un rendez-vous telle que la voit le client (ADR 006).
 *
 * - Fuseau du client inconnu ou invalide : repli sur celui du professionnel, sans erreur (CA4).
 * - Si l'heure murale du client diffère de celle du professionnel à cet instant, l'heure du professionnel
 *   est rendue en plus, avec `dayOffset` : jour du client moins jour du professionnel (-1 : la veille pour le
 *   client, +1 : le lendemain). Deux fuseaux à la même heure à cet instant (Londres et Casablanca en hiver)
 *   ne donnent qu'une heure.
 *
 * La phrase finale (« 18 h 00 à Paris — 17 h 00 au Maroc ») est assemblée par la clé `time.twoZones`,
 * dont le texte est fixé par le PO ; ce module ne fournit que ses morceaux.
 */
export function formatTimeForClient(input: {
  instant: Date;
  clientTimeZone: unknown;
  professionalTimeZone: string;
  locale: DisplayLocale;
}): ClientTimeDisplay {
  const { instant, professionalTimeZone, locale } = input;
  const clientTimeZone = resolveClientTimeZone(input.clientTimeZone, professionalTimeZone);
  const client = toZonedTimeText(instant, clientTimeZone, locale);
  const isSameWallClock =
    getUtcOffsetMinutes(clientTimeZone, instant) === getUtcOffsetMinutes(professionalTimeZone, instant);
  if (isSameWallClock) {
    return { client, professional: null };
  }
  const dayOffset = Math.round(
    (getCalendarDay(instant, clientTimeZone) - getCalendarDay(instant, professionalTimeZone)) / DAY_MS,
  );
  return { client, professional: { ...toZonedTimeText(instant, professionalTimeZone, locale), dayOffset } };
}
