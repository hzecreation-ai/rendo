import { getTranslations } from "next-intl/server";
import { type ReactNode, Suspense } from "react";
import { getSessionUser } from "../../../../auth/server";
import { ThemeScope } from "../../../../components/theme-scope";
import { NavigationProgress } from "../../../../navigation/navigation-progress";
import { isClientAccountVisible } from "../../../../server/feature-flags";
import { getPageTheme } from "../../../../server/request-professional";

/**
 * C4 ouvert depuis « Mes rendez-vous » (`/mes-rendez-vous/{id}`, ticket 027-b ; avis de l'architecte du 2026-12-19,
 * parties 1 et 6) : **thème du professionnel du rendez-vous** (ADR 007), lu par le compte client connecté (zone
 * `client-account-appointment`, même lecture que la page). Sans session, compte caché ou rendez-vous introuvable pour
 * ce compte : identité du produit (la page renvoie à C6 ou répond « introuvable », sans rien révéler).
 *
 * Hors du groupe `(produit)` : sa propre mise en page, seul `ThemeScope` de ces pages. Barre de chargement commune
 * (règle du ticket 046) à la couleur du thème ; pas de `loading.tsx`.
 */
export default async function ClientAccountAppointmentLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ id: string }>;
}) {
  const [{ id }, user, tCommon] = await Promise.all([
    params,
    isClientAccountVisible() ? getSessionUser() : Promise.resolve(null),
    getTranslations("common"),
  ]);
  const theme = await getPageTheme(
    user ? { kind: "client-account-appointment", userId: user.id, appointmentId: id } : { kind: "product" },
  );
  return (
    <ThemeScope theme={theme} className="flex min-h-dvh flex-col">
      {children}
      <Suspense fallback={null}>
        <NavigationProgress loadingLabel={tCommon("loading")} />
      </Suspense>
    </ThemeScope>
  );
}
