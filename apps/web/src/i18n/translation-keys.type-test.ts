import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";

/**
 * Garde-fou des clés de traduction (ticket 039, CA4 ; ADR 007, « Complément du 2026-12-14 », point 2).
 *
 * Fichier compilé par `pnpm typecheck`, jamais exécuté ni importé par l'application. Chaque appel faux est
 * marqué `@ts-expect-error` : tant que l'augmentation de `app-config.ts` s'applique, TypeScript les refuse et
 * tout va bien. Si elle cesse un jour de s'appliquer (clés devenues de simples `string`), ces marques
 * deviennent inutiles et `pnpm typecheck` échoue (« Unused '@ts-expect-error' directive »).
 */

/** Côté serveur (`getTranslations`). */
export async function checkServerTranslationKeys(): Promise<void> {
  const t = await getTranslations("sampleElements");
  t("title");

  const tLanguage = await getTranslations("common.language");
  tLanguage("label");

  // @ts-expect-error -- clé inexistante dans `sampleElements`.
  t("titel");

  // @ts-expect-error -- espace de noms inexistant.
  await getTranslations("unknownScreen");

  // @ts-expect-error -- langue autre que `fr` / `ar`.
  await getTranslations({ locale: "en", namespace: "common" });
}

/** Côté composant (`useTranslations`). Jamais appelé : seuls les types comptent. */
export function useClientTranslationKeysCheck(): void {
  const t = useTranslations("common");
  t("loading");
  t("language.fr");

  // @ts-expect-error -- clé inexistante dans `common`.
  t("loadingg");

  // @ts-expect-error -- espace de noms inexistant.
  useTranslations("unknownScreen");
}
