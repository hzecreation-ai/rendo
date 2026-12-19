import { describe, expect, it } from "vitest";
import {
  AUTH_CODE_DELIVERY_POLL_INTERVAL_MS,
  AUTH_CODE_DELIVERY_POLL_MAX_MS,
  type AuthCodeMessageStatus,
  authCodeDeliveryOf,
  canPollAuthCodeDeliveryAgain,
  isAuthCodeDeliveryFinal,
  isAuthCodeDeliveryId,
  nextAuthCodeMessageStatus,
} from "./auth-code-delivery";

// Ticket 027-f : état d'envoi d'un code WhatsApp, sans base ni réseau.

describe("nextAuthCodeMessageStatus", () => {
  it.each<[AuthCodeMessageStatus, AuthCodeMessageStatus, AuthCodeMessageStatus | null]>([
    ["SENT", "DELIVERED", "DELIVERED"],
    ["SENT", "READ", "READ"],
    ["DELIVERED", "READ", "READ"],
    ["SENT", "FAILED", "FAILED"],
    // Jamais de retour en arrière ; un statut final ne change plus.
    ["DELIVERED", "SENT", null],
    ["READ", "DELIVERED", null],
    ["DELIVERED", "FAILED", null],
    ["FAILED", "DELIVERED", null],
    ["FAILED", "FAILED", null],
    ["SENT", "SENT", null],
  ])("%s puis %s → %s", (current, incoming, expected) => {
    expect(nextAuthCodeMessageStatus(current, incoming)).toBe(expected);
  });
});

describe("authCodeDeliveryOf", () => {
  it("introuvable → UNKNOWN ; parti → PENDING ; remis ou lu → DELIVERED", () => {
    expect(authCodeDeliveryOf(null)).toBe("UNKNOWN");
    expect(authCodeDeliveryOf({ status: "SENT", errorCode: null })).toBe("PENDING");
    expect(authCodeDeliveryOf({ status: "DELIVERED", errorCode: null })).toBe("DELIVERED");
    expect(authCodeDeliveryOf({ status: "READ", errorCode: null })).toBe("DELIVERED");
  });

  it("échec 131026 → NO_WHATSAPP (encadré 4g) ; autre échec → FAILED (4h)", () => {
    expect(authCodeDeliveryOf({ status: "FAILED", errorCode: "131026" })).toBe("NO_WHATSAPP");
    expect(authCodeDeliveryOf({ status: "FAILED", errorCode: "131049" })).toBe("FAILED");
    expect(authCodeDeliveryOf({ status: "FAILED", errorCode: null })).toBe("FAILED");
  });

  it("seul PENDING fait redemander", () => {
    expect(isAuthCodeDeliveryFinal("PENDING")).toBe(false);
    for (const delivery of ["DELIVERED", "NO_WHATSAPP", "FAILED", "UNKNOWN"] as const) {
      expect(isAuthCodeDeliveryFinal(delivery)).toBe(true);
    }
  });
});

describe("canPollAuthCodeDeliveryAgain : toutes les 3 s pendant 30 s au plus", () => {
  it("dix demandes au plus", () => {
    let elapsed = 0;
    let requests = 0;
    while (canPollAuthCodeDeliveryAgain(elapsed)) {
      elapsed += AUTH_CODE_DELIVERY_POLL_INTERVAL_MS;
      requests += 1;
    }
    expect(requests).toBe(AUTH_CODE_DELIVERY_POLL_MAX_MS / AUTH_CODE_DELIVERY_POLL_INTERVAL_MS);
    expect(elapsed).toBe(AUTH_CODE_DELIVERY_POLL_MAX_MS);
  });
});

describe("isAuthCodeDeliveryId", () => {
  it("accepte un UUID, refuse le reste", () => {
    expect(isAuthCodeDeliveryId("0f8fad5b-d9cb-469f-a165-70867728950e")).toBe(true);
    for (const value of ["", "1", "wamid.ABC", "0F8FAD5B-D9CB-469F-A165-70867728950E", 42, null, undefined]) {
      expect(isAuthCodeDeliveryId(value)).toBe(false);
    }
  });
});
