/**
 * Jour et heure du rendez-vous sous le titre de l'écran d'entrée (maquette C5, 2.2), écrits par le serveur à
 * l'heure du Maroc : le jour en gras, puis la ligne de l'heure, l'heure en gras. Client : « 16 h 00 (heure du
 * Maroc, GMT) » (`time.oneZone`) ; professionnel : « 16 h 00 – 17 h 00 », sans mention (décision 26).
 */
export function VideoWhen({
  day,
  time,
  timeLine,
  isTimeLineLtr = false,
}: {
  day: string;
  /** Partie à mettre en gras dans `timeLine` (l'heure seule), ou toute la ligne. */
  time: string;
  timeLine: string;
  /** Plage horaire du professionnel en arabe : écrite de gauche à droite, début à gauche (comme P6). */
  isTimeLineLtr?: boolean;
}) {
  const index = timeLine.indexOf(time);
  return (
    <p className="leading-snug">
      <strong className="font-semibold text-text">{day}</strong>
      <br />
      {index < 0 ? (
        timeLine
      ) : (
        <>
          {timeLine.slice(0, index)}
          <strong className="font-semibold text-text">
            <bdi dir={isTimeLineLtr ? "ltr" : undefined}>{time}</bdi>
          </strong>
          {timeLine.slice(index + time.length)}
        </>
      )}
    </p>
  );
}
