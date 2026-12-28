/** Nombre de fuseaux gardés en mémoire, au plus : un fuseau peut venir du navigateur d'un client. */
export const MAX_CACHED_TIME_ZONES = 50;

const wallClockFormats = new Map<string, Intl.DateTimeFormat>();

/**
 * Lecture de l'heure murale d'un fuseau, gardée d'un appel à l'autre : la créer coûte bien plus cher que s'en servir
 * (BUG-054). Au-delà de la limite, le fuseau gardé depuis le plus longtemps sort. Un fuseau inconnu lève une
 * `RangeError` à la création, donc n'est jamais gardé.
 */
function getWallClockFormat(timeZone: string): Intl.DateTimeFormat {
  const cached = wallClockFormats.get(timeZone);
  if (cached) return cached;
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  });
  if (wallClockFormats.size >= MAX_CACHED_TIME_ZONES) {
    const [oldest] = wallClockFormats.keys();
    if (oldest !== undefined) wallClockFormats.delete(oldest);
  }
  wallClockFormats.set(timeZone, format);
  return format;
}

/**
 * Décalage d'un fuseau IANA par rapport à UTC, en minutes, à un instant donné
 * (positif à l'est de Greenwich : Paris en hiver = +60).
 *
 * Calculé avec la base de fuseaux de Node.js (ADR 006 : toutes les conversions se font sur le serveur) :
 * on lit l'heure murale du fuseau à cet instant, puis on la compare à l'heure UTC.
 * Lève une `RangeError` si le fuseau est inconnu.
 */
export function getUtcOffsetMinutes(timeZone: string, instant: Date): number {
  const parts = getWallClockFormat(timeZone).formatToParts(instant);
  const field = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((part) => part.type === type)?.value);
  const wallClockAsUtc = Date.UTC(
    field("year"),
    field("month") - 1,
    field("day"),
    field("hour"),
    field("minute"),
  );
  const instantToTheMinute = Math.floor(instant.getTime() / 60_000) * 60_000;
  return Math.round((wallClockAsUtc - instantToTheMinute) / 60_000);
}
