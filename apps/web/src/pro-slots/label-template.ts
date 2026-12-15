/**
 * Textes de P3 qui dépendent de ce qui est à l'écran (jour, numéro de plage, heures) : la page les traduit une fois
 * avec ces repères à la place des paramètres, et le formulaire (dans le navigateur) les remplace. Aucun fichier de
 * traduction n'est envoyé au navigateur. Remplacement par découpage : un `$` dans une valeur reste un `$`.
 */
export const TEMPLATE_MARKERS = {
  day: "\u0000day\u0000",
  n: "\u0000n\u0000",
  hours: "\u0000hours\u0000",
} as const;

export type TemplateValues = Partial<Record<keyof typeof TEMPLATE_MARKERS, string | number>>;

export function fillTemplate(template: string, values: TemplateValues): string {
  let result = template;
  for (const [name, value] of Object.entries(values) as Array<
    [keyof typeof TEMPLATE_MARKERS, string | number]
  >) {
    result = result.split(TEMPLATE_MARKERS[name]).join(String(value));
  }
  return result;
}
