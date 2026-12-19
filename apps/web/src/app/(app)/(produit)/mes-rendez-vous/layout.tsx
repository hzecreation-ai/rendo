import { getTranslations } from "next-intl/server";
import { type ReactNode, Suspense } from "react";
import { NavigationProgress } from "../../../../navigation/navigation-progress";

/**
 * Écran C7 « Mes rendez-vous » (ticket 027-b) : identité du produit, posée par la mise en page `(produit)`.
 *
 * Barre de chargement commune (règle du ticket 046, confirmée pour C7 par l'architecte le 2026-12-19, partie 6) :
 * quand le client ouvre un rendez-vous ou demande les plus anciens, l'écran reste affiché et la fine barre, prune,
 * court en haut. Aucun fichier `loading.tsx` sous `/mes-rendez-vous` : pas de squelette gris.
 */
export default async function ClientAppointmentsLayout({ children }: { children: ReactNode }) {
  const tCommon = await getTranslations("common");
  return (
    <>
      {children}
      <Suspense fallback={null}>
        <NavigationProgress loadingLabel={tCommon("loading")} />
      </Suspense>
    </>
  );
}
