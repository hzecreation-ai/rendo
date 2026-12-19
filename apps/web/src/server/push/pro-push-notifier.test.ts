import type { ProPushTarget } from "@rdv/db";
import { FakePushSender } from "@rdv/integrations";
import { describe, expect, it, vi } from "vitest";
import { type ProPushDependencies, sendProPushNotification } from "./pro-push-notifier";

// Ticket 024 (CA3, CA4, CA6) : envoi à chaque appareil, appareil expiré retiré, aucune erreur ne remonte.
const APPOINTMENT_ID = "0b8f1c2e-1111-4222-8333-944455556666";
const PHONE = { endpoint: "https://fcm.googleapis.com/fcm/send/telephone", p256dh: "p", auth: "a" };
const COMPUTER = { endpoint: "https://wns2-par02p.notify.windows.com/w/?token=1", p256dh: "p", auth: "a" };

function target(overrides: Partial<ProPushTarget> = {}): ProPushTarget {
  return {
    appointmentId: APPOINTMENT_ID,
    bookedName: "Karim Benali",
    startsAt: new Date("2026-12-22T14:30:00Z"),
    timeZone: "Africa/Casablanca",
    locale: "fr",
    subscriptions: [PHONE, COMPUTER],
    ...overrides,
  };
}

function dependencies(overrides: Partial<ProPushDependencies> = {}) {
  const sender = new FakePushSender({ log: () => undefined });
  const deps = {
    sender,
    findTarget: vi.fn(async () => target()),
    deleteExpired: vi.fn(async () => undefined),
    log: vi.fn(),
    ...overrides,
  } satisfies ProPushDependencies;
  return { sender, deps };
}

const REQUEST = { event: "BOOKED" as const, professionalId: "pro-1", appointmentId: APPOINTMENT_ID };

describe("notification au professionnel", () => {
  it("part vers chaque appareil du professionnel (plusieurs appareils)", async () => {
    const { sender, deps } = dependencies();
    expect(await sendProPushNotification(REQUEST, deps)).toEqual({ sent: 2, expired: 0, failed: 0 });
    expect(deps.findTarget).toHaveBeenCalledWith("pro-1", APPOINTMENT_ID);
    expect(sender.sentPushes.map((push) => push.target.endpoint)).toEqual([
      PHONE.endpoint,
      COMPUTER.endpoint,
    ]);
    expect(sender.sentPushes[0]?.message.title).toBe("Nouveau rendez-vous");
  });

  it("appareil expiré (410) : retiré ; panne d'un autre : notée sans adresse, rien d'autre", async () => {
    const log = vi.fn();
    const { sender, deps } = dependencies({ log });
    sender.expireEndpoint(PHONE.endpoint);
    sender.failEndpoint(COMPUTER.endpoint);
    expect(await sendProPushNotification(REQUEST, deps)).toEqual({ sent: 0, expired: 1, failed: 1 });
    expect(deps.deleteExpired).toHaveBeenCalledExactlyOnceWith(PHONE.endpoint);
    expect(log).toHaveBeenCalledOnce();
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/fcm|windows|Karim/);
  });

  it("sans notifications disponibles, sans appareil ou sans rendez-vous : rien ne part", async () => {
    const withoutSender = dependencies({ sender: null });
    expect(await sendProPushNotification(REQUEST, withoutSender.deps)).toEqual({
      sent: 0,
      expired: 0,
      failed: 0,
    });
    expect(withoutSender.deps.findTarget).not.toHaveBeenCalled();

    const noDevice = dependencies({ findTarget: vi.fn(async () => target({ subscriptions: [] })) });
    expect(await sendProPushNotification(REQUEST, noDevice.deps)).toMatchObject({ sent: 0 });

    const gone = dependencies({ findTarget: vi.fn(async () => null) });
    expect(await sendProPushNotification(REQUEST, gone.deps)).toMatchObject({ sent: 0 });
  });

  it("base injoignable : aucune erreur ne remonte, une ligne au journal", async () => {
    const { deps } = dependencies({
      findTarget: vi.fn(async () => {
        throw new Error("connexion refusée");
      }),
    });
    await expect(sendProPushNotification(REQUEST, deps)).resolves.toEqual({ sent: 0, expired: 0, failed: 0 });
    expect(deps.log).toHaveBeenCalledWith(
      "error",
      expect.any(String),
      expect.objectContaining({ name: "Error" }),
    );
  });

  it("20 réservations en une minute : une notification par rendez-vous, chacune avec son étiquette", async () => {
    const { sender, deps } = dependencies({
      findTarget: vi.fn(async (_pro: string, appointmentId: string) =>
        target({ appointmentId, subscriptions: [PHONE] }),
      ),
    });
    const ids = Array.from(
      { length: 20 },
      (_, index) => `0b8f1c2e-1111-4222-8333-${String(index).padStart(12, "0")}`,
    );
    await Promise.all(
      ids.map((appointmentId) => sendProPushNotification({ ...REQUEST, appointmentId }, deps)),
    );
    expect(sender.sentPushes.map((push) => push.message.tag).sort()).toEqual([...ids].sort());
  });
});
