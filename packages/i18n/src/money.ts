import type { AppLocale } from "./locales";

/** Espace insécable. Entre deux groupes de chiffres, elle garde aussi leur ordre dans un texte arabe. */
const NO_BREAK_SPACE = "\u00A0";

const CURRENCY: Record<AppLocale, string> = { fr: "DH", ar: "درهم" };

/**
 * Montant en dirhams à partir des centimes, devise comprise (ticket 059-h) : « 1 200 DH », « 99,50 DH » /
 * « 1 200 درهم ». Chiffres occidentaux dans les deux langues ; les centimes ne s'écrivent que s'il y en a.
 */
export function formatDirhams(centimes: number, locale: AppLocale): string {
  const whole = String(Math.floor(centimes / 100)).replace(/\B(?=(\d{3})+$)/g, NO_BREAK_SPACE);
  const rest = centimes % 100;
  const amount = rest === 0 ? whole : `${whole},${String(rest).padStart(2, "0")}`;
  return `${amount}${NO_BREAK_SPACE}${CURRENCY[locale]}`;
}
