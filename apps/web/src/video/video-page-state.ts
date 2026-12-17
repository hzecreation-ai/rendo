import { type VideoEntryAppointment, checkVideoEntryTiming } from "@rdv/domain";
import { openingRefreshPlan } from "./video-join-timing";

/**
 * Page à montrer en ouvrant l'écran C5 (ticket 022-e, CA2 et CA3 ; maquette `c5-visio.md`, tableau 2.4), calculée
 * par le **serveur** avec son heure (jamais celle du téléphone) : l'entrée, ou une page qui dit pourquoi on ne peut
 * pas entrer, sans demander l'accès à la caméra pour rien.
 *
 * Ordre : un rendez-vous annulé ou terminé le reste, quel que soit le navigateur ; puis le navigateur qui ne
 * convient pas (il faut changer de navigateur avant tout, même trop tôt) ; puis « trop tôt ».
 */
export type VideoPageState =
  | { kind: "ENTRY" }
  | { kind: "CANCELLED" }
  | { kind: "ENDED" }
  /** Rendez-vous sur place : le lien ne mène à aucune visio (page « lien plus valable » côté client). */
  | { kind: "NOT_VIDEO" }
  | { kind: "UNSUPPORTED_BROWSER" }
  /**
   * Trop tôt : `opensAt` à annoncer ; `opensInMs` (délai donné par le serveur) pour passer seul à l'entrée à
   * l'heure d'ouverture (question 4, décision 46), ou `null` si l'ouverture est trop loin (plus d'un jour) : la
   * page ne bascule pas seule et l'aide reste vraie au prochain chargement.
   */
  | { kind: "TOO_EARLY"; opensAt: Date; opensInMs: number | null };

export function videoPageStateOf(
  appointment: VideoEntryAppointment,
  now: Date,
  isUnsupportedBrowser: boolean,
): VideoPageState {
  const timing = checkVideoEntryTiming(appointment, now);
  if (!timing.isAllowed && timing.reason === "NOT_VIDEO") return { kind: "NOT_VIDEO" };
  if (!timing.isAllowed && timing.reason === "CANCELLED") return { kind: "CANCELLED" };
  if (!timing.isAllowed && timing.reason === "ENDED") return { kind: "ENDED" };
  if (isUnsupportedBrowser) return { kind: "UNSUPPORTED_BROWSER" };
  if (timing.isAllowed) return { kind: "ENTRY" };
  const plan = openingRefreshPlan(
    timing.opensAt.getTime() - now.getTime(),
    timing.closesAt.getTime() - now.getTime(),
  );
  return { kind: "TOO_EARLY", opensAt: timing.opensAt, opensInMs: plan ? plan.firstDelayMs : null };
}
