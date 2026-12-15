/**
 * Compteur « {n} caractères sur {max} » de P2 : la page le traduit une fois avec ces repères à la place des
 * nombres, et le formulaire (dans le navigateur) remplace les repères à chaque frappe. Aucun fichier de traduction
 * n'est envoyé au navigateur.
 */
export const COUNT_MARKER = "\u0000n\u0000";
export const MAX_MARKER = "\u0000max\u0000";

export function fillCounter(template: string, count: number, max: number): string {
  return template.replace(COUNT_MARKER, String(count)).replace(MAX_MARKER, String(max));
}
