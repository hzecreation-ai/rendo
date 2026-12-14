/**
 * Décalage d'un fuseau IANA par rapport à UTC, en minutes, à un instant donné
 * (positif à l'est de Greenwich : Paris en hiver = +60).
 *
 * Calculé avec la base de fuseaux de Node.js (ADR 006 : toutes les conversions se font sur le serveur) :
 * on lit l'heure murale du fuseau à cet instant, puis on la compare à l'heure UTC.
 * Lève une `RangeError` si le fuseau est inconnu.
 */
export function getUtcOffsetMinutes(timeZone: string, instant: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  }).formatToParts(instant);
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
