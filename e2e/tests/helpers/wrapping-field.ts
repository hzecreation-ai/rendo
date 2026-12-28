import type { Locator, Page } from "@playwright/test";

/**
 * Mesures d'un champ qui passe à la ligne (ticket 049, `WrappingTextField`) : nombre de lignes affichées, texte
 * caché (défilement dans le champ, de côté ou vers le bas) et hauteur. Un champ « se lit en entier » quand rien
 * n'est caché.
 */
export async function wrappingFieldMetrics(
  field: Locator,
): Promise<{ lines: number; hiddenWidth: number; hiddenHeight: number; height: number }> {
  return field.evaluate((element) => {
    const style = getComputedStyle(element);
    const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    const lineHeight = parseFloat(style.lineHeight);
    return {
      lines: Math.round((element.scrollHeight - padding) / lineHeight),
      hiddenWidth: element.scrollWidth - element.clientWidth,
      hiddenHeight: element.scrollHeight - element.clientHeight,
      height: element.getBoundingClientRect().height,
    };
  });
}

/** Nom de 60 caractères et métier de 80 caractères (les plus longs acceptés), en français et en arabe. */
export const LONGEST_PROFILE_TEXTS = {
  fr: {
    name: "Cabinet Atlas de traduction juridique et assermentée, Rabat.",
    profession: "Traductrice assermentée près la cour d’appel, contrats commerciaux et documents.",
  },
  ar: {
    name: "مكتب الأطلس للترجمة القانونية المحلفة والاستشارات في الرباط.",
    profession: "مترجمة محلفة لدى محكمة الاستئناف ومتخصصة في العقود التجارية والوثائق الرسمية لكم",
  },
} as const;

/**
 * Retient les scripts des pages ouvertes ensuite (BUG-056, réseau lent) : la page se lit et se remplit, mais React n'a
 * pas encore pris la main. La fonction rendue les laisse passer.
 */
export async function holdScripts(page: Page): Promise<() => void> {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/_next/static/chunks/*.js", async (route) => {
    await released;
    await route.continue();
  });
  return release;
}
