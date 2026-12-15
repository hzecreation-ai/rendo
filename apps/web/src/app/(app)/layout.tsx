import { DEFAULT_LOCALE, isLocale, textDirection } from "@rdv/i18n";
import type { Metadata, Viewport } from "next";
import { getLocale } from "next-intl/server";
import type { ReactNode } from "react";
import { cairo } from "../../fonts";
import "../globals.css";

// Langue et sens d'écriture posés par le serveur (ticket 007, CA1) ; le thème, par chaque groupe de pages
// (`data-theme`, ADR 007 ; composant au ticket 032-a).
export const metadata: Metadata = {
  title: "Rendo",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const requestLocale = await getLocale();
  const locale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
  return (
    <html lang={locale} dir={textDirection(locale)} className={cairo.variable}>
      <body>{children}</body>
    </html>
  );
}
