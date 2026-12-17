import { ConnectionQuality, DisconnectReason } from "livekit-client";
import { describe, expect, it } from "vitest";
import {
  RECONNECT_GIVE_UP_MS,
  afterDisconnect,
  isWeakConnection,
  networkNoticeOf,
  nextReconnectDelayMs,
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
