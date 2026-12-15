/**
 * Titre du jour choisi et mention de l'heure (ticket 014, CA10 ; maquette C1, partie 5) : la mention « Heures du
 * Maroc (GMT) » est dite une seule fois, à côté du titre, jamais sur une case d'heure ; `null` quand le fuseau du
 * professionnel n'est pas celui du Maroc. Partagé par la page (serveur) et le squelette du changement de jour.
 */
export function DayHeading({
  id,
  title,
  timeZoneNote,
}: {
  id?: string;
  title: string;
  timeZoneNote: string | null;
}) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5">
      <h2 id={id} className="text-subtitle leading-snug font-semibold [overflow-wrap:anywhere]">
        {title}
      </h2>
      {timeZoneNote ? <p className="text-small text-text-muted">{timeZoneNote}</p> : null}
    </div>
  );
}
