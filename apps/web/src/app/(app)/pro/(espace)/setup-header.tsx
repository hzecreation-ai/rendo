import { SignOutButton } from "./sign-out-button";

/** Nombre d'écrans de la mise en route : P2 « Votre profil », P3 « Vos créneaux », P4 « Votre lien ». */
export const SETUP_STEP_COUNT = 3;

export interface SetupHeaderProps {
  /** Étape en cours (1 à 3). */
  current: number;
  /** « Étape 1 sur 3 : votre profil », déjà traduit (`proSetup.step`). */
  stepLabel: string;
  signOutLabel: string;
}

/**
 * Bandeau des écrans de la mise en route (maquette P2, P3, P4) : nom du produit, étape en cours et barre de
 * progression (décorative : l'étape est lue dans le texte), sans menu. Le lien « Se déconnecter » reste au bout
 * (provisoire, ticket 020) : sans lui, on ne pourrait pas changer de compte avant d'avoir fini la mise en route.
 */
export function SetupHeader({ current, stepLabel, signOutLabel }: SetupHeaderProps) {
  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border bg-surface px-4 py-2 min-[56em]:px-10">
      <p className="flex items-center gap-2.5 font-heading text-subtitle font-semibold">
        <span
          aria-hidden="true"
          className="h-[1.6em] w-[1.4em] shrink-0 rounded-t-[0.7em] rounded-b-[0.2em] bg-primary"
        />
        <bdi>Rendo</bdi>
      </p>
      <div className="flex min-w-[9em] flex-1 flex-col gap-1.5 min-[56em]:ms-auto min-[56em]:max-w-xs">
        <p className="text-small font-semibold text-text-muted">{stepLabel}</p>
        <ol aria-hidden="true" className="grid grid-cols-3 gap-1">
          {Array.from({ length: SETUP_STEP_COUNT }, (_, index) => (
            <li
              key={index}
              className={`h-1.5 rounded-full ${index < current ? "bg-primary" : "bg-border"}`}
            />
          ))}
        </ol>
      </div>
      <SignOutButton label={signOutLabel} />
    </header>
  );
}
