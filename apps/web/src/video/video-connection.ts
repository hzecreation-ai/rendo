import {
  ConnectionQuality,
  DisconnectReason,
  ParticipantEvent,
  type ReconnectContext,
  type ReconnectPolicy,
} from "livekit-client";

/**
 * Réseau de la salle de visio (ticket 022-e, CA1 ; maquette `c5-visio.md`, tableau 2.4, critère 10 ; ADR 003) :
 * reconnexion automatique, abandon après environ 30 secondes, et ce que l'écran montre quand la connexion se ferme.
 * Règles pures, sans navigateur.
 */

/** Au-delà, la page cesse d'essayer seule et propose « Réessayer » (maquette, planche 4c : « environ 30 s »). */
export const RECONNECT_GIVE_UP_MS = 30_000;

/** Attentes entre deux essais : vite d'abord (simple coupure), puis toutes les 3 secondes environ. */
const RECONNECT_DELAYS_MS = [0, 300, 1_200, 2_700];
const LATER_RECONNECT_DELAY_MS = 3_000;

/**
 * Attente avant le prochain essai de reconnexion, ou `null` pour abandonner (la salle se ferme alors, et l'écran
 * montre « La connexion a été coupée »). Un essai n'est jamais lancé s'il doit commencer après les 30 secondes.
 */
export function nextReconnectDelayMs(
  context: Pick<ReconnectContext, "retryCount" | "elapsedMs">,
): number | null {
  const delayMs = RECONNECT_DELAYS_MS[context.retryCount] ?? LATER_RECONNECT_DELAY_MS;
  return context.elapsedMs + delayMs >= RECONNECT_GIVE_UP_MS ? null : delayMs;
}

export const VIDEO_RECONNECT_POLICY: ReconnectPolicy = { nextRetryDelayInMs: nextReconnectDelayMs };

/** Ce que l'écran montre quand la salle se ferme. */
export type AfterDisconnect =
  /** « Raccrocher » : page « Vous avez quitté la visio ». */
  | "LEFT"
  /**
   * Le même lien (ou la même session) est entré sur un autre appareil et a pris la place (022-b, S-053) : page à
   * part, **sans** reconnexion automatique (sinon les deux appareils se sortiraient l'un l'autre).
   */
  | "OPENED_ELSEWHERE"
  /** Toute autre fermeture (réseau perdu, reconnexion abandonnée, serveur) : « La connexion a été coupée ». */
  | "CONNECTION_LOST";

export function afterDisconnect(reason: DisconnectReason | undefined): AfterDisconnect {
  if (reason === DisconnectReason.CLIENT_INITIATED) return "LEFT";
  if (reason === DisconnectReason.DUPLICATE_IDENTITY) return "OPENED_ELSEWHERE";
  return "CONNECTION_LOST";
}

/** Qualité de connexion qui justifie le bandeau « connexion faible ». */
export function isWeakConnection(quality: ConnectionQuality | undefined): boolean {
  return quality === ConnectionQuality.Poor || quality === ConnectionQuality.Lost;
}

/** Bandeau à montrer : la connexion de la personne passe d'abord (elle peut agir : couper sa caméra). */
export type NetworkNotice = "WEAK" | "WEAK_OTHER" | null;

export function networkNoticeOf(isOwnWeak: boolean, isOtherWeak: boolean): NetworkNotice {
  if (isOwnWeak) return "WEAK";
  return isOtherWeak ? "WEAK_OTHER" : null;
}

/**
 * Le bandeau ne disparaît qu'après quelques secondes de bonne connexion : une qualité qui oscille ne le fait pas
 * clignoter (ni annoncer sans cesse par le lecteur d'écran).
 */
export const NETWORK_NOTICE_HOLD_MS = 5_000;

/** Ce qu'il faut d'une personne de la salle (`Participant` de LiveKit) pour suivre sa qualité de connexion. */
export type QualitySource = {
  connectionQuality: ConnectionQuality;
  on(
    event: ParticipantEvent.ConnectionQualityChanged,
    listener: (quality: ConnectionQuality) => void,
  ): unknown;
  off(
    event: ParticipantEvent.ConnectionQualityChanged,
    listener: (quality: ConnectionQuality) => void,
  ): unknown;
};

/**
 * Suit la connexion d'une personne pour le bandeau « connexion faible » : `onChange(true)` dès qu'elle est faible ou
 * perdue, **y compris à l'arrivée** (qualité déjà connue avant le premier changement, BUG-015), `onChange(false)`
 * seulement après `NETWORK_NOTICE_HOLD_MS` de bonne connexion (minuterie lancée une fois, pas relancée à chaque
 * bonne qualité reçue). L'état de départ est toujours annoncé. Rend la fonction qui arrête l'écoute et la minuterie,
 * et remet l'état à « pas faible ».
 */
export function watchWeakConnection(source: QualitySource, onChange: (isWeak: boolean) => void): () => void {
  let isWeak = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const onQuality = (quality: ConnectionQuality) => {
    if (isWeakConnection(quality)) {
      clearTimeout(timer);
      timer = undefined;
      if (!isWeak) {
        isWeak = true;
        onChange(true);
      }
    } else if (isWeak && timer === undefined) {
      timer = setTimeout(() => {
        timer = undefined;
        isWeak = false;
        onChange(false);
      }, NETWORK_NOTICE_HOLD_MS);
    }
  };
  // État de départ toujours annoncé, faible ou non : une nouvelle écoute (l'autre qui revient sous le même nom)
  // ne doit jamais hériter du bandeau de la précédente (revue du BUG-015).
  isWeak = isWeakConnection(source.connectionQuality);
  onChange(isWeak);
  source.on(ParticipantEvent.ConnectionQualityChanged, onQuality);
  return () => {
    source.off(ParticipantEvent.ConnectionQualityChanged, onQuality);
    clearTimeout(timer);
    timer = undefined;
    // Arrêt (même pendant les 5 s de retrait) : l'état revient à « pas faible », rien ne reste affiché.
    if (isWeak) {
      isWeak = false;
      onChange(false);
    }
  };
}
