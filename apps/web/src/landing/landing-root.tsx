import { type AppLocale, textDirection } from "@rdv/i18n";
import type { ReactNode } from "react";
import { ThemeScope } from "../components/theme-scope";
import { fraunces, notoNaskhArabic } from "../fonts";
import { ServiceWorkerRegistration } from "../installable/service-worker-registration";

/**
 * Élément racine de la page de présentation (ADR 007, « Complément du 2026-12-14 », point 1 ; ticket 033,
 * CA1 bis), commun aux deux mises en page racines minces `app/(landing)/layout.tsx` (`/`, `fr`) et
 * `app/ar/layout.tsx` (`/ar`, `ar`). La langue est fixée par le fichier, jamais lue dans le cookie : la page
 * est rendue à l'avance.
 *
 * Identité du produit (`brand`), jamais un thème de professionnel. Une seule famille de police : celle des
 * grands titres de la langue de la page (Fraunces en français, Noto Naskh Arabic en arabe) ; le texte courant
 * est dans la police du téléphone ou de l'ordinateur.
 *
 * `overflow-wrap: anywhere` : un mot trop long pour la largeur (320 px, police à 200 %, police du système plus
 * large que prévu) passe à la ligne au lieu d'élargir la page.
 */
export function LandingRoot({ locale, children }: { locale: AppLocale; children: ReactNode }) {
  const headingFont = locale === "ar" ? notoNaskhArabic : fraunces;
  return (
    <html lang={locale} dir={textDirection(locale)} className={headingFont.variable}>
      <body>
        <ThemeScope theme="brand" className="flex min-h-dvh flex-col [overflow-wrap:anywhere]">
          {children}
        </ThemeScope>
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
