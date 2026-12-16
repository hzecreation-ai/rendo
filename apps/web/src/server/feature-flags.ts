/**
 * Interrupteurs des fonctions construites mais encore cachées (ADR 008, point 6). Lus par le serveur à chaque
 * requête, jamais figés dans le JavaScript du navigateur (pas de `NEXT_PUBLIC_`) : changer la variable sur
 * l'hébergeur suffit, après un redémarrage, sans nouvelle version. Les composants du navigateur reçoivent la
 * valeur par leurs propriétés.
 */

type Environment = Readonly<Record<string, string | undefined>>;

/**
 * Valeur de l'interrupteur `AGENDA_VIEWS_VISIBLE` quand la variable est absente ou illisible : **vrai** depuis le
 * ticket 016-c, qui rend le sélecteur visible (rien à saisir sur l'hébergeur). La variable reste un filet :
 * `AGENDA_VIEWS_VISIBLE=false` sur l'hébergeur cache le sélecteur après un redémarrage, sans nouvelle version.
 */
export const AGENDA_VIEWS_VISIBLE_DEFAULT = true;

/** Lit un interrupteur : `"true"` → allumé, `"false"` → éteint, sinon la valeur par défaut écrite dans le code. */
function readSwitch(value: string | undefined, fallback: boolean): boolean {
  if (value === "true") return true;
  if (value === "false") return false;
  return fallback;
}

/**
 * Sélecteur Jour / Semaine / Mois de l'agenda, mémoire par appareil (cookie `agendaView`) et `?view=` de
 * l'adresse (fiche 016, « Comment la fonction reste cachée »). Éteint : l'agenda est toujours en « Jour ».
 */
export function areAgendaViewsVisible(environment: Environment = process.env): boolean {
  return readSwitch(environment.AGENDA_VIEWS_VISIBLE, AGENDA_VIEWS_VISIBLE_DEFAULT);
}
