import type { ReactNode } from "react";
import { AppointmentLinkLayout } from "../../../../components/appointment-link-layout";

/**
 * Pages de `/rdv/{jeton}` : thème du professionnel du rendez-vous (ticket 032-b) ; écran C4 « Votre rendez-vous »
 * (ticket 021-e, `page.tsx`). Lien plus valable : identité du produit.
 */
export default async function ManageLinkLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return (
    <AppointmentLinkLayout token={token} purpose="MANAGE">
      {children}
    </AppointmentLinkLayout>
  );
}
