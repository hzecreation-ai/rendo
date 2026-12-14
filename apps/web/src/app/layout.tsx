import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

// Mise en page provisoire : langue, direction et thème seront posés par le serveur aux tickets 007 et 032-b.
export const metadata: Metadata = {
  title: "RDV Pro",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" dir="ltr">
      <body>{children}</body>
    </html>
  );
}
