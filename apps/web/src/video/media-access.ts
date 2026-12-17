/**
 * Accès à la caméra et au micro avant d'entrer dans la visio (ticket 022-c, CA1 et CA4 ; maquette C5, planches 1a à
 * 1f). Règles sans navigateur, testées seules ; `video-prejoin.tsx` les applique aux vraies demandes.
 *
 * **Une seule demande** : la caméra et le micro sont demandés ensemble, dès l'arrivée (décision 46 du porteur). Si
 * cette demande échoue, on ne redemande **pas** le micro seul quand le navigateur dit qu'il n'est pas encore
 * accordé : ce serait une seconde fenêtre d'autorisation. On ne le redemande que s'il est déjà accordé (caméra seule
 * refusée dans les réglages du site) ou si le navigateur ne sait pas répondre (Safari ancien).
 */

/** État de l'accès, tel que l'écran d'entrée le montre. */
export type MediaAccess =
  /** Demande en cours : « En attente de votre réponse… », bouton « Entrer » inactif (planche 1a). */
  | { kind: "WAITING" }
  /** Caméra et micro accordés : aperçu, bascules, « Entrer dans la visio » (planche 1b). */
  | { kind: "READY" }
  /** Caméra refusée, micro accordé : « Entrer sans caméra » (planche 1d, CA4). */
  | { kind: "CAMERA_DENIED" }
  /** Micro et caméra refusés : « Réessayer », lien « Entrer quand même » (planche 1e). */
  | { kind: "ALL_DENIED" }
  /**
   * Caméra ou micro qui ne répond pas (occupé par une autre appli, absent) : « Réessayer » (planche 1f). `hasMic` :
   * le micro seul a pu être ouvert (ordinateur sans caméra) ; on peut alors entrer sans caméra.
   */
  | { kind: "UNAVAILABLE"; hasMic: boolean };

/** Nature d'un échec de `getUserMedia` d'après le nom de l'erreur (spécification Media Capture). */
export type MediaFailure = "DENIED" | "UNAVAILABLE";

/** Refus de la personne ou du navigateur ; tout le reste (appareil occupé, absent, contraintes) : « ne répond pas ». */
export function classifyMediaError(error: unknown): MediaFailure {
  const name = typeof error === "object" && error !== null && "name" in error ? String(error.name) : "";
  return name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError"
    ? "DENIED"
    : "UNAVAILABLE";
}

/** Réponse de `navigator.permissions.query({ name: "microphone" })`, ou `UNKNOWN` si le navigateur ne sait pas. */
export type MicPermission = "GRANTED" | "DENIED" | "PROMPT" | "UNKNOWN";

export function toMicPermission(state: string | undefined): MicPermission {
  if (state === "granted") return "GRANTED";
  if (state === "denied") return "DENIED";
  if (state === "prompt") return "PROMPT";
  return "UNKNOWN";
}

/**
 * Après l'échec de la demande commune : faut-il essayer le micro seul ? Oui s'il ne peut pas provoquer une seconde
 * fenêtre d'autorisation (micro déjà accordé), ou si le navigateur ne dit rien de l'état du micro ; jamais s'il est
 * refusé ou encore à demander (la personne vient de refuser ou de fermer la fenêtre : on attend « Réessayer »).
 */
export function shouldTryMicAlone(failure: MediaFailure, micPermission: MicPermission): boolean {
  if (failure === "UNAVAILABLE") return micPermission !== "DENIED";
  return micPermission === "GRANTED" || micPermission === "UNKNOWN";
}

/** État final, d'après l'échec de la demande commune et le résultat de l'essai du micro seul (s'il a eu lieu). */
export function accessAfterFailure(failure: MediaFailure, hasMicAlone: boolean): MediaAccess {
  if (failure === "DENIED") return hasMicAlone ? { kind: "CAMERA_DENIED" } : { kind: "ALL_DENIED" };
  return { kind: "UNAVAILABLE", hasMic: hasMicAlone };
}

/** Peut-on entrer maintenant, et avec quoi (action principale de l'écran d'entrée) ? */
export function entryOptionOf(access: MediaAccess): "WAIT" | "ENTER" | "AUDIO_ONLY" | "RETRY" {
  switch (access.kind) {
    case "WAITING":
      return "WAIT";
    case "READY":
      return "ENTER";
    case "CAMERA_DENIED":
      return "AUDIO_ONLY";
    case "ALL_DENIED":
      return "RETRY";
    case "UNAVAILABLE":
      return access.hasMic ? "AUDIO_ONLY" : "RETRY";
  }
}
