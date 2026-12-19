import type { AuthCodeDelivery } from "@rdv/domain";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startDeliveryPolling } from "./delivery-polling";

// Ticket 027-f, CA3 : l'écran du code demande l'état de l'envoi toutes les 3 s pendant 30 s au plus, s'arrête dès
// une réponse définitive, et s'arrête sans rien signaler si le réseau coupe. Minuteries simulées.

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

function start(answers: AuthCodeDelivery[] | (() => Promise<AuthCodeDelivery>), online = () => true) {
  const queue = Array.isArray(answers) ? [...answers] : [];
  const check = vi.fn(
    Array.isArray(answers) ? async () => queue.shift() ?? ("PENDING" as AuthCodeDelivery) : answers,
  );
  const onFinal = vi.fn();
  const stop = startDeliveryPolling({
    check,
    onFinal,
    isOnline: online,
    now: () => Date.now(),
    schedule: (run, delayMs) => setTimeout(run, delayMs),
    cancel: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
  });
  return { check, onFinal, stop };
}

describe("startDeliveryPolling", () => {
  it("première demande après 3 s, puis toutes les 3 s ; dix demandes au plus (30 s), sans réponse définitive", async () => {
    const { check, onFinal } = start([]);
    await vi.advanceTimersByTimeAsync(2_999);
    expect(check).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(check).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(27_000);
    expect(check).toHaveBeenCalledTimes(10);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(check).toHaveBeenCalledTimes(10);
    expect(onFinal).not.toHaveBeenCalled();
  });

  it.each<AuthCodeDelivery>(["NO_WHATSAPP", "FAILED", "DELIVERED", "UNKNOWN"])(
    "réponse définitive %s : annoncée une fois, plus aucune demande",
    async (final) => {
      const { check, onFinal } = start(["PENDING", final]);
      await vi.advanceTimersByTimeAsync(30_000);
      expect(check).toHaveBeenCalledTimes(2);
      expect(onFinal).toHaveBeenCalledExactlyOnceWith(final);
    },
  );

  it("réseau coupé : arrêt sans rien signaler", async () => {
    let isOnline = true;
    const { check, onFinal } = start([], () => isOnline);
    await vi.advanceTimersByTimeAsync(3_000);
    isOnline = false;
    await vi.advanceTimersByTimeAsync(30_000);
    expect(check).toHaveBeenCalledTimes(1);
    expect(onFinal).not.toHaveBeenCalled();
  });

  it("demande en erreur (réseau, serveur) : arrêt sans rien signaler", async () => {
    const { check, onFinal } = start(async () => {
      throw new TypeError("Failed to fetch");
    });
    await vi.advanceTimersByTimeAsync(30_000);
    expect(check).toHaveBeenCalledTimes(1);
    expect(onFinal).not.toHaveBeenCalled();
  });

  it("arrêtée par l'écran (nouvel envoi, page quittée) : plus de demande, réponse en vol ignorée", async () => {
    let answer: (value: AuthCodeDelivery) => void = () => {};
    const { check, onFinal, stop } = start(
      () =>
        new Promise<AuthCodeDelivery>((resolve) => {
          answer = resolve;
        }),
    );
    await vi.advanceTimersByTimeAsync(3_000);
    expect(check).toHaveBeenCalledTimes(1);
    stop();
    answer("NO_WHATSAPP");
    await vi.advanceTimersByTimeAsync(30_000);
    expect(onFinal).not.toHaveBeenCalled();
    expect(check).toHaveBeenCalledTimes(1);
  });

  it("onglet mis de côté au-delà de 30 s (passage à WhatsApp) : une dernière demande au retour, puis arrêt", async () => {
    const { check } = start([]);
    // Minuterie retardée : on avance l'horloge sans la déclencher, puis elle part d'un coup.
    vi.setSystemTime(Date.now() + 45_000);
    await vi.advanceTimersByTimeAsync(3_000);
    expect(check).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(check).toHaveBeenCalledTimes(1);
  });
});
