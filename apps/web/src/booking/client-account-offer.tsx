import { Button } from "../components/ui/button";
import { ListIcon } from "../components/ui/icons";

/** Textes de l'encadré, déjà traduits par la page (`booking.done.createAccount*`). */
export interface ClientAccountOfferLabels {
  title: string;
  hint: string;
  submit: string;
}

/**
 * Place de l'encadré autour de « Terminé » (maquette, parties 2 et 5) : avant sur téléphone, après sur ordinateur et
 * quand la police est très agrandie (colonne de moins de 16 em). La page rend les deux places, une seule est affichée
 * (`display: none` pour l'autre) : l'ordre de lecture et du clavier suit ainsi toujours ce qu'on voit. Les deux
 * conditions sont exactement contraires ; la colonne (`main`) est le conteneur mesuré.
 */
const PLACES = {
  BEFORE_FINISH: {
    titleId: "client-account-offer-before",
    classes: "hidden flex-1 px-4 pb-6 @min-[16em]:max-[56em]:block",
  },
  AFTER_FINISH: {
    titleId: "client-account-offer-after",
    classes: "px-4 pt-6 pb-6 min-[56em]:px-6 min-[56em]:pt-0 min-[56em]:pb-12 @min-[16em]:max-[56em]:hidden",
  },
} as const;

/**
 * Encadré facultatif « Retrouvez tous vos rendez-vous » de C3 (ticket 027-x, CA2 ; maquette `c3-proposition-compte.md`),
 * dans le thème du professionnel. Bouton à contour : « Terminé » reste le seul bouton plein. Formulaire sans champ :
 * marche sans JavaScript, et aucun numéro ne passe par la page ni par l'adresse.
 */
export function ClientAccountOffer({
  place,
  action,
  labels,
}: {
  place: keyof typeof PLACES;
  action: () => Promise<void>;
  labels: ClientAccountOfferLabels;
}) {
  const { titleId, classes } = PLACES[place];
  return (
    <div className={classes}>
      <section
        aria-labelledby={titleId}
        className="@container rounded-card border border-border-input bg-surface p-4"
      >
        <div className="flex flex-col gap-2.5">
          <h2
            id={titleId}
            className="flex items-center gap-2 font-heading text-subtitle leading-snug font-semibold"
          >
            <ListIcon className="shrink-0 text-primary-text @max-[13em]:hidden" />
            <span className="min-w-0 hyphens-auto [overflow-wrap:anywhere]">{labels.title}</span>
          </h2>
          <p className="text-text-muted">{labels.hint}</p>
          <form action={action} className="flex flex-col min-[56em]:items-start">
            <Button type="submit" variant="secondary">
              {labels.submit}
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
}

/**
 * Client déjà connecté (ticket 027-x, CA6) : une ligne, sans encadré ni bouton. Même numéro que la réservation : avec
 * le lien vers « Mes rendez-vous » ; autre numéro : la phrase seule, discrète, sans répéter le numéro.
 */
export function ClientAccountStatus({
  text,
  link,
}: {
  text: string;
  link?: { href: string; label: string };
}) {
  if (!link) return <p className="text-message text-text-muted">{text}</p>;
  return (
    <p className="flex flex-wrap items-center gap-x-2.5 text-message">
      <span>{text}</span>
      <a
        href={link.href}
        className="inline-flex min-h-12 items-center font-semibold text-primary-text underline underline-offset-[3px] [overflow-wrap:anywhere]"
      >
        {link.label}
      </a>
    </p>
  );
}
