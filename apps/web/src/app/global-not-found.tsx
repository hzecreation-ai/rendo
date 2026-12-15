import type { Metadata, Viewport } from "next";
// Contenu de la page 404 intégrée de Next.js : celui que le site affichait déjà avant le ticket 039.
import BuiltinNotFound from "next/dist/client/components/builtin/not-found";
import { cairo } from "../fonts";
import "./globals.css";

/**
 * Page « introuvable » des adresses qui ne correspondent à aucune page (ticket 039, CA2).
 *
 * Il n'y a plus de mise en page racine commune (`app/layout.tsx` est devenue `app/(app)/layout.tsx`, ADR 007) :
 * sans ce fichier, Next.js sert sa page 404 nue, sans `lang` ni styles du site. Ce fichier (option
 * `experimental.globalNotFound`) la remplace : même contenu qu'avant, en français, thème A « Argile » en
 * attendant l'identité du produit (ticket 032-a). La page soignée (maquette, textes) viendra avec 014 et 032-b.
 */
export const metadata: Metadata = {
  title: "Rendo",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function GlobalNotFound() {
  return (
    <html lang="fr" dir="ltr" data-theme="clay" className={cairo.variable}>
      <body>
        <BuiltinNotFound />
      </body>
    </html>
  );
}
