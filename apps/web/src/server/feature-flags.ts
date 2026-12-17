import { DEFAULT_IS_VIDEO_VISIBLE } from "@rdv/domain";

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

/**
 * Valeur de l'interrupteur `REMINDERS_VISIBLE` quand la variable est absente ou illisible : **faux**, et il le reste
 * (décision de l'architecte du 2026-12-16, ticket 018). La variable est posée à `true` sur l'hébergeur **seulement en
 * même temps que `WHATSAPP_MODE=real`** (recette au 021-z, production au 028) : l'écran ne promet un message que s'il
 * part vraiment (S-046). En local et sur le deuxième serveur des tests de bout en bout, elle peut être allumée.
 */
export const REMINDERS_VISIBLE_DEFAULT = false;

/**
 * Ce que les écrans disent des messages WhatsApp (ticket 018 : aperçu du message d'annulation et phrases d'envoi sur
 * P6 ; ticket 021-f : carte « Messages WhatsApp »). Éteint : « Pensez à prévenir {client} vous-même. », sans aperçu.
 * Ne règle pas l'envoi : la tâche planifiée ne lit pas cet interrupteur (ticket 021-c) ; ne lit pas `WHATSAPP_MODE`.
 */
export function areRemindersVisible(environment: Environment = process.env): boolean {
  return readSwitch(environment.REMINDERS_VISIBLE, REMINDERS_VISIBLE_DEFAULT);
}

/**
 * Valeur de l'interrupteur `VIDEO_VISIBLE` quand la variable est absente ou illisible : **faux** (fiche 022, « Comment
 * la fonction reste cachée »), la même valeur que celle du choix du modèle de rappel (`DEFAULT_IS_VIDEO_VISIBLE` du
 * domaine). Posée à `true` sur l'hébergeur au ticket 022-z, avec le vrai service de visio.
 */
export const VIDEO_VISIBLE_DEFAULT = DEFAULT_IS_VIDEO_VISIBLE;

/**
 * La visio (ticket 022) : écran C5 `/visio/{jeton}`, entrée du professionnel `/pro/rendez-vous/{id}/visio` et route
 * `POST /api/visio/entree` (ticket 022-c). Éteint : ces adresses répondent « introuvable ».
 */
export function isVideoVisible(environment: Environment = process.env): boolean {
  return readSwitch(environment.VIDEO_VISIBLE, VIDEO_VISIBLE_DEFAULT);
}
