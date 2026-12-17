import { ConnectionQuality, DisconnectReason, ParticipantEvent } from "livekit-client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  NETWORK_NOTICE_HOLD_MS,
  RECONNECT_GIVE_UP_MS,
  type QualitySource,
  afterDisconnect,
  isWeakConnection,
  networkNoticeOf,
  nextReconnectDelayMs,
  watchWeakConnection,
} from "./video-connection";

// Ticket 022-e, CA1 : reconnexion automatique, abandon après environ 30 secondes, fermeture de la salle.
describe("reconnexion automatique", () => {
  it("premiers essais rapides, puis toutes les 3 secondes", () => {
    expect(nextReconnectDelayMs({ retryCount: 0, elapsedMs: 0 })).toBe(0);
    expect(nextReconnectDelayMs({ retryCount: 1, elapsedMs: 100 })).toBe(300);
    expect(nextReconnectDelayMs({ retryCount: 2, elapsedMs: 500 })).toBe(1_200);
    expect(nextReconnectDelayMs({ retryCount: 3, elapsedMs: 2_000 })).toBe(2_700);
    expect(nextReconnectDelayMs({ retryCount: 4, elapsedMs: 5_000 })).toBe(3_000);
    expect(nextReconnectDelayMs({ retryCount: 9, elapsedMs: 20_000 })).toBe(3_000);
  });

  it("abandon quand le prochain essai commencerait après 30 secondes", () => {
    expect(nextReconnectDelayMs({ retryCount: 10, elapsedMs: 26_999 })).toBe(3_000);
    expect(nextReconnectDelayMs({ retryCount: 10, elapsedMs: 27_000 })).toBeNull();
    expect(nextReconnectDelayMs({ retryCount: 0, elapsedMs: RECONNECT_GIVE_UP_MS })).toBeNull();
  });

  it("jamais d'essai sans fin : chaque attente rapproche de l'abandon", () => {
    let elapsedMs = 0;
    let retryCount = 0;
    for (;;) {
      const delayMs = nextReconnectDelayMs({ retryCount, elapsedMs });
      if (delayMs === null) break;
      // Un essai qui échoue prend au moins un peu de temps.
      elapsedMs += delayMs + 100;
      retryCount += 1;
      expect(retryCount).toBeLessThan(100);
    }
    expect(elapsedMs).toBeLessThanOrEqual(RECONNECT_GIVE_UP_MS + 100);
  });
});

describe("fermeture de la salle", () => {
  it("« Raccrocher » : page « Vous avez quitté la visio »", () => {
    expect(afterDisconnect(DisconnectReason.CLIENT_INITIATED)).toBe("LEFT");
  });

  it("même lien entré sur un autre appareil : page à part, sans reconnexion automatique", () => {
    expect(afterDisconnect(DisconnectReason.DUPLICATE_IDENTITY)).toBe("OPENED_ELSEWHERE");
  });

  it.each([
    ["raison inconnue", undefined],
    ["reconnexion abandonnée", DisconnectReason.UNKNOWN_REASON],
    ["échec de connexion", DisconnectReason.JOIN_FAILURE],
    ["signal fermé", DisconnectReason.SIGNAL_CLOSE],
    ["salle supprimée", DisconnectReason.ROOM_DELETED],
    ["serveur arrêté", DisconnectReason.SERVER_SHUTDOWN],
  ])("%s : « La connexion a été coupée »", (_, reason) => {
    expect(afterDisconnect(reason)).toBe("CONNECTION_LOST");
  });
});

describe("connexion faible", () => {
  it("faible ou perdue : bandeau ; bonne ou excellente : rien", () => {
    expect(isWeakConnection(ConnectionQuality.Poor)).toBe(true);
    expect(isWeakConnection(ConnectionQuality.Lost)).toBe(true);
    expect(isWeakConnection(ConnectionQuality.Good)).toBe(false);
    expect(isWeakConnection(ConnectionQuality.Excellent)).toBe(false);
    expect(isWeakConnection(ConnectionQuality.Unknown)).toBe(false);
    expect(isWeakConnection(undefined)).toBe(false);
  });

  it("sa propre connexion passe avant celle de l'autre (on peut agir : couper sa caméra)", () => {
    expect(networkNoticeOf(true, true)).toBe("WEAK");
    expect(networkNoticeOf(true, false)).toBe("WEAK");
    expect(networkNoticeOf(false, true)).toBe("WEAK_OTHER");
    expect(networkNoticeOf(false, false)).toBeNull();
  });
});

/** Personne de la salle, réduite à sa qualité de connexion et à l'événement qui la signale. */
function fakeParticipant(initialQuality: ConnectionQuality) {
  let listener: ((quality: ConnectionQuality) => void) | undefined;
  const source: QualitySource = {
    connectionQuality: initialQuality,
    on: (event, callback) => {
      expect(event).toBe(ParticipantEvent.ConnectionQualityChanged);
      listener = callback;
    },
    off: (event, callback) => {
      expect(event).toBe(ParticipantEvent.ConnectionQualityChanged);
      if (listener === callback) listener = undefined;
    },
  };
  return {
    source,
    change(quality: ConnectionQuality) {
      source.connectionQuality = quality;
      listener?.(quality);
    },
    isListening: () => listener !== undefined,
  };
}

// BUG-015, cas 2 (M3) : la qualité au moment de l'arrivée compte, pas seulement ses changements.
describe("bandeau « connexion faible » au fil de la visio", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("qualité déjà faible à l'arrivée : bandeau tout de suite, sans attendre un changement", () => {
    const onChange = vi.fn();
    watchWeakConnection(fakeParticipant(ConnectionQuality.Poor).source, onChange);
    expect(onChange).toHaveBeenLastCalledWith(true);
  });

  it("connexion perdue à l'arrivée : bandeau aussi", () => {
    const onChange = vi.fn();
    watchWeakConnection(fakeParticipant(ConnectionQuality.Lost).source, onChange);
    expect(onChange).toHaveBeenLastCalledWith(true);
  });

  it("bonne qualité à l'arrivée : aucun bandeau", () => {
    const onChange = vi.fn();
    watchWeakConnection(fakeParticipant(ConnectionQuality.Good).source, onChange);
    vi.advanceTimersByTime(NETWORK_NOTICE_HOLD_MS * 2);
    expect(onChange).not.toHaveBeenCalledWith(true);
  });

  it("faible à l'arrivée puis bonne : retiré seulement après 5 s de bonne connexion", () => {
    const participant = fakeParticipant(ConnectionQuality.Poor);
    const onChange = vi.fn();
    watchWeakConnection(participant.source, onChange);
    participant.change(ConnectionQuality.Good);
    vi.advanceTimersByTime(NETWORK_NOTICE_HOLD_MS - 1);
    expect(onChange).toHaveBeenLastCalledWith(true);
    vi.advanceTimersByTime(1);
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it("une qualité qui oscille ne fait pas clignoter le bandeau", () => {
    const participant = fakeParticipant(ConnectionQuality.Good);
    const onChange = vi.fn();
    watchWeakConnection(participant.source, onChange);
    participant.change(ConnectionQuality.Poor);
    expect(onChange).toHaveBeenLastCalledWith(true);
    participant.change(ConnectionQuality.Good);
    vi.advanceTimersByTime(NETWORK_NOTICE_HOLD_MS - 1_000);
    participant.change(ConnectionQuality.Poor);
    participant.change(ConnectionQuality.Excellent);
    vi.advanceTimersByTime(NETWORK_NOTICE_HOLD_MS - 1);
    expect(onChange).toHaveBeenLastCalledWith(true);
    vi.advanceTimersByTime(1);
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it("arrêt pendant les 5 s de retrait : état remis à « pas faible », plus d'écoute ni de minuterie", () => {
    const participant = fakeParticipant(ConnectionQuality.Poor);
    const onChange = vi.fn();
    const stop = watchWeakConnection(participant.source, onChange);
    participant.change(ConnectionQuality.Good);
    stop();
    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(participant.isListening()).toBe(false);
    const callsAfterStop = onChange.mock.calls.length;
    vi.advanceTimersByTime(NETWORK_NOTICE_HOLD_MS * 2);
    expect(onChange).toHaveBeenCalledTimes(callsAfterStop);
  });

  it("nouvelle écoute en bonne qualité (l'autre revient sous le même nom) : `onChange(false)` tout de suite", () => {
    const onChange = vi.fn();
    watchWeakConnection(fakeParticipant(ConnectionQuality.Good).source, onChange);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it("l'autre part avec une connexion faible et revient en bonne qualité : le bandeau ne reste pas", () => {
    // Même fonction de rappel pour les deux écoutes, comme l'état du composant (une seule identité suivie).
    let isShown = false;
    const onChange = (isWeak: boolean) => {
      isShown = isWeak;
    };
    const first = fakeParticipant(ConnectionQuality.Poor);
    const stopFirst = watchWeakConnection(first.source, onChange);
    expect(isShown).toBe(true);
    stopFirst();
    watchWeakConnection(fakeParticipant(ConnectionQuality.Excellent).source, onChange);
    expect(isShown).toBe(false);
    vi.advanceTimersByTime(NETWORK_NOTICE_HOLD_MS * 2);
    expect(isShown).toBe(false);
  });

  it("bonnes qualités répétées : la minuterie de retrait n'est pas relancée", () => {
    const participant = fakeParticipant(ConnectionQuality.Poor);
    const onChange = vi.fn();
    watchWeakConnection(participant.source, onChange);
    participant.change(ConnectionQuality.Good);
    for (let elapsedMs = 0; elapsedMs < NETWORK_NOTICE_HOLD_MS - 1_000; elapsedMs += 1_000) {
      vi.advanceTimersByTime(1_000);
      participant.change(ConnectionQuality.Excellent);
    }
    vi.advanceTimersByTime(1_000);
    expect(onChange).toHaveBeenLastCalledWith(false);
  });
});
