"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { ThemeScope } from "../../components/theme-scope";
import { Button } from "../../components/ui/button";

/**
 * Page d'erreur des pages du site (BUG-011) : remplace la page de Next.js, en anglais, pour toute erreur imprévue
 * (page qui n'a pas pu se charger, coupure du réseau pendant un envoi que le formulaire n'a pas su rattraper).
 * Dans la langue du visiteur, au vouvoiement, avec l'identité du produit (on ne sait pas toujours chez quel
 * professionnel on était). Une seule action : « Réessayer », qui recharge la page depuis le serveur.
 *
 * Textes fournis par le layout du groupe (`errorPage.*`, `common.retry`). Aucun détail de l'erreur à l'écran.
 */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("errorPage");
  const tCommon = useTranslations("common");
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Le titre prend le focus : le lecteur d'écran annonce que la page a changé.
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  return (
    <ThemeScope theme="brand" className="flex min-h-dvh flex-col [overflow-wrap:anywhere]">
      <title>{t("metaTitle")}</title>
      <main
        data-error-page=""
        className="flex flex-1 flex-col items-center justify-center gap-4 px-5 py-10 text-center min-[56em]:px-10"
      >
        <h1
          ref={titleRef}
          tabIndex={-1}
          className="font-heading text-[1.625rem] leading-tight font-semibold hyphens-auto min-[56em]:text-[2.125rem]"
        >
          {t("title")}
        </h1>
        <p className="max-w-[32ch] text-text-muted">{t("text")}</p>
        <Button type="button" onClick={() => retry()} className="mt-2">
          {tCommon("retry")}
        </Button>
      </main>
    </ThemeScope>
  );
}
