import { DEFAULT_IS_VIDEO_VISIBLE } from "@rdv/domain";

type Environment = Readonly<Record<string, string | undefined>>;

/**
 * Interrupteur `VIDEO_VISIBLE` lu par la tâche planifiée (ticket 022-d, CA2 ; branché ici comme prévu au 021-c) :
 * allumé, un rendez-vous en visio reçoit `rappel_visio` avec son bouton « Rejoindre la visio » ; éteint ou absent,
 * `rappel_sur_place`. Même lecture que le site (`apps/web/src/server/feature-flags.ts`) : `"true"` → allumé,
 * `"false"` → éteint, sinon **faux** (`DEFAULT_IS_VIDEO_VISIBLE`). Posée à `true` chez l'hébergeur au ticket 022-z,
 * sur le site **et** sur la tâche, en même temps.
 */
export function isVideoVisible(environment: Environment = process.env): boolean {
  if (environment.VIDEO_VISIBLE === "true") return true;
  if (environment.VIDEO_VISIBLE === "false") return false;
  return DEFAULT_IS_VIDEO_VISIBLE;
}
