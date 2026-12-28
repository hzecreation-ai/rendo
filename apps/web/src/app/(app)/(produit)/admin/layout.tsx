import { type ReactNode, Suspense } from "react";
import { ADMIN_TEXTS } from "../../../../admin/admin-texts";
import { NavigationProgress } from "../../../../navigation/navigation-progress";

/**
 * Pages de l'administration (ticket 059-k) : identité du produit, posée par la mise en page `(produit)`. Aucune donnée
 * ici : une mise en page n'est pas recalculée à chaque navigation, chaque page appelle donc sa garde elle-même.
 *
 * Jamais de `loading.tsx` sous `/admin` : la réponse partirait avant la garde, avec un statut 200. L'écran d'avant reste
 * affiché, avec la fine barre commune.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <Suspense fallback={null}>
        <NavigationProgress loadingLabel={ADMIN_TEXTS.shared.loading} />
      </Suspense>
    </>
  );
}
