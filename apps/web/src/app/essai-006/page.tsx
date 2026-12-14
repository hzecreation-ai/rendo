import type { Metadata } from "next";
import { readVapidKeys } from "@/essai-006/trial-config";
import { TrialPanel } from "./trial-panel";

// ESSAI JETABLE du ticket 006 : page cachée (liée nulle part, non indexée), sans design ni traduction.
export const metadata: Metadata = {
  title: "Essai 006",
  robots: { index: false, follow: false, nocache: true },
};

// Lue à chaque visite : les clés VAPID sont saisies chez Render sans reconstruire le site.
export const dynamic = "force-dynamic";

export default function TrialPage() {
  return (
    <main className="mx-auto max-w-prose p-6">
      <h1 className="text-2xl font-semibold">Essai : notifications, caméra et micro</h1>
      <TrialPanel vapidPublicKey={readVapidKeys()?.publicKey ?? null} />
    </main>
  );
}
