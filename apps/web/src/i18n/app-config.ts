import type { AppLocale, Messages } from "@rdv/i18n";

/**
 * Clés de traduction vérifiées par TypeScript (ticket 039, CA3 ; ADR 007, « Complément du 2026-12-14 », point 2).
 *
 * Une clé ou un espace de noms inexistant dans `t("…")`, ou une langue autre que `fr` / `ar`, fait échouer
 * `pnpm typecheck`. Les messages français servent de référence ; l'arabe a les mêmes clés (test de parité
 * de `@rdv/i18n`). Les arguments des messages (`{nom}`) ne sont pas vérifiés (hors périmètre).
 *
 * L'interface `AppConfig` est déclarée dans `use-intl` ; `use-intl` est donc une dépendance directe de
 * `apps/web` (même version que celle de next-intl) pour que l'augmentation l'atteigne. Le garde-fou
 * `translation-keys.type-test.ts` échoue si elle cesse de s'appliquer.
 */
declare module "next-intl" {
  interface AppConfig {
    Locale: AppLocale;
    Messages: Messages;
  }
}
