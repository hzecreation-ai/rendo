import type { ReactNode } from "react";
import { AppointmentLinkLayout } from "../../../../components/appointment-link-layout";

/**
 * Pages de `/visio/{jeton}` : thème du professionnel du rendez-vous (ticket 032-b), pour l'écran C5 « Visio »
 * (ticket 022-c).
 */
export default async function VideoLinkLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return (
    <AppointmentLinkLayout token={token} purpose="JOIN_VIDEO">
      {children}
    </AppointmentLinkLayout>
  );
}
