import type { AppLocale } from "@rdv/i18n";
import { ProductLogo } from "../../../../components/product-logo";
import { SignOutButton } from "./sign-out-button";

/**
 * Nombre d'écrans de la mise en route : P2 « Votre profil », P3 « Vos créneaux » (ticket 011-b, décision 38 : le
 * lien de réservation n'est plus une étape, il s'ouvre depuis l'agenda).
 */
export const SETUP_STEP_COUNT = 2;

export interface SetupHeaderProps {
  /** Étape en cours (1 ou 2). */
  current: number;
  /**
   * « Étape 1 sur 2 : votre profil », déjà traduit (`proSetup.step`). Absent (P2 rouvert pour prouver un numéro
   * déclaré, ticket 040-a, CA5) : ni étape ni barre, la mise en route est faite.
   */
  stepLabel?: string;
  signOutLabel: string;
  /** Nom du produit dans la langue de la page (`product.name`). */
  productName: string;
  /** Langue de la page : variante du nom dessiné du logo. */
  locale: AppLocale;
}

/**
 * Bandeau des écrans de la mise en route (maquette P2, P3) : logo du produit, étape en cours et barre de
 * progression (décorative : l'étape est lue dans le texte), sans menu. Le lien « Se déconnecter » reste au bout
 * (`proSettings.logout.label`) : sans lui, on ne pourrait pas changer de compte avant d'avoir fini la mise en route ;
 * ensuite, il n'est plus que dans les Réglages (ticket 020).
 */
export function SetupHeader({ current, stepLabel, signOutLabel, productName, locale }: SetupHeaderProps) {
  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border bg-surface px-4 py-2 min-[56em]:px-10">
      {/* Logo de Rendo, sans lien : on ne quitte pas une étape par le logo (logo.md, BUG-005). */}
      <p className="flex min-h-12 items-center text-subtitle">
        <ProductLogo name={productName} locale={locale} />
      </p>
      {stepLabel === undefined ? (
        <div className="flex-1" />
      ) : (
        <div className="flex min-w-[9em] flex-1 flex-col gap-1.5 min-[56em]:ms-auto min-[56em]:max-w-xs">
          <p className="text-small font-semibold text-text-muted">{stepLabel}</p>
          <ol aria-hidden="true" className="grid grid-cols-2 gap-1">
            {Array.from({ length: SETUP_STEP_COUNT }, (_, index) => (
              <li
                key={index}
                className={`h-1.5 rounded-full ${index < current ? "bg-primary" : "bg-border"}`}
              />
            ))}
          </ol>
        </div>
      )}
      <SignOutButton label={signOutLabel} />
    </header>
  );
}
