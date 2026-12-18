/** Contenu des aperçus de la page des clients (C1 réduite), déjà traduit par la page (aucun texte en dur). */
export interface ClientPagePreviewContent {
  initials: string;
  displayName: string;
  profession: string;
  /** `booking.chooseSlot.title` (« Choisissez un créneau »). */
  title: string;
  /** Jours de la bande : abrégé (« mar. ») et numéro du jour ; le deuxième est le jour choisi. */
  days: { shortName: string; dayOfMonth: number }[];
  /** Heures montrées ; la troisième est l'heure choisie. */
  times: string[];
}

const SELECTED_DAY_INDEX = 1;
const SELECTED_TIME_INDEX = 2;

/**
 * Page du client réduite (maquette P10, partie 2 ; contenu de C1) : pastille d'initiales, nom, métier, titre,
 * jours, heures. Dessinée dans le thème du bloc qui l'entoure (`ThemePreviewScope`) : seulement des jetons du
 * thème, jamais de couleur en dur. Sans script ni lien : une image faite de texte, cachée au lecteur d'écran par
 * son conteneur.
 *
 * - `thumb` : miniature d'une carte (trois jours, trois heures, petite taille de texte) ;
 * - `large` : grand aperçu de l'ordinateur (quatre jours avec leur numéro, six heures).
 */
export function ClientPagePreview({
  content,
  size,
}: {
  content: ClientPagePreviewContent;
  size: "thumb" | "large";
}) {
  const isLarge = size === "large";
  const days = isLarge ? content.days.slice(0, 4) : content.days.slice(0, 3);
  const times = isLarge ? content.times : content.times.slice(0, 3);
  return (
    <div
      className={[
        "flex flex-col bg-bg font-body text-text",
        isLarge
          ? "min-h-[26em] gap-3 p-4 text-[0.8125rem] leading-snug"
          : "gap-1.5 p-2 text-[0.5625rem] leading-tight",
      ].join(" ")}
    >
      <div className="flex items-center gap-[0.4em]">
        <span
          dir="auto"
          className="grid size-[2.2em] shrink-0 place-items-center rounded-avatar bg-avatar-bg font-semibold text-avatar-text"
        >
          {content.initials}
        </span>
        <span className="flex min-w-0 flex-col">
          <bdi dir="auto" className="block font-semibold [overflow-wrap:anywhere]">
            {content.displayName}
          </bdi>
          {content.profession ? (
            <bdi dir="auto" className="block text-[0.9em] text-text-muted [overflow-wrap:anywhere]">
              {content.profession}
            </bdi>
          ) : null}
        </span>
      </div>
      {/* Petite barre décorative de la couleur d'accent (le safran de « Nuit et safran » n'est jamais un texte). */}
      {isLarge ? <span className="h-[0.35em] w-2/5 rounded-full bg-accent" /> : null}
      <span className={`font-heading font-semibold ${isLarge ? "text-[1.2em]" : ""}`}>{content.title}</span>
      <span className="flex gap-[0.3em]">
        {days.map((day, index) => (
          <span
            key={`${day.shortName}-${day.dayOfMonth}`}
            className={[
              "flex flex-1 flex-col items-center rounded-control border py-[0.2em] text-center",
              index === SELECTED_DAY_INDEX
                ? "border-primary bg-primary text-on-primary"
                : "border-border-input bg-surface",
            ].join(" ")}
          >
            <span>{day.shortName}</span>
            {isLarge ? <span>{day.dayOfMonth}</span> : null}
          </span>
        ))}
      </span>
      <span className="flex flex-wrap gap-[0.3em]">
        {times.map((time, index) => (
          <span
            key={time}
            dir="ltr"
            className={[
              "rounded-slot border px-[0.55em] py-[0.15em] whitespace-nowrap",
              index === SELECTED_TIME_INDEX
                ? "border-primary bg-primary text-on-primary"
                : "border-border-input bg-surface",
            ].join(" ")}
          >
            {time}
          </span>
        ))}
      </span>
    </div>
  );
}
