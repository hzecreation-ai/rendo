import type { ReactNode } from "react";
import { AppointmentLinkLayout } from "../../../../components/appointment-link-layout";

/**
 * Pages de `/rdv/{jeton}` : thème du professionnel du rendez-vous (ticket 032-b). Aucune page encore : l'écran
 * C4 « Votre rendez-vous » (ticket 021-e) s'ajoutera ici et prendra le bon jeu sans code de plus.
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
