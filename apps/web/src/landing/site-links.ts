import type { AppLocale } from "@rdv/i18n";

/**
 * Lien de la page de présentation vers le reste du site (ADR 007, « Complément du 2026-12-14 », point 1 ;
 * ticket 033, CA2 bis). Le reste du site prend sa langue dans le cookie : le lien passe par `/langue`, qui
 * retient la langue de la page puis mène à `path`. Un visiteur venu de `/ar` arrive ainsi sur P1 en arabe.
 */
export function linkInLocale(locale: AppLocale, path: string): string {
  return `/langue?vers=${locale}&retour=${encodeURIComponent(path)}`;
}
