import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { findAccessLinkAppointment, generateAccessToken, hashAccessToken } from "./access-links";
import type { DbClient } from "./client";

// Ticket 021-b, CA1 : jeton aléatoire de 128 bits, encodé pour une adresse ; seul son hash est enregistré.
describe("jeton de lien personnel", () => {
  it("128 bits aléatoires en base64url : 22 caractères sûrs dans une adresse, jamais deux fois le même", () => {
    const tokens = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      const token = generateAccessToken();
      expect(token).toMatch(/^[A-Za-z0-9_-]{22}$/);
      expect(Buffer.from(token, "base64url")).toHaveLength(16);
      tokens.add(token);
    }
    expect(tokens.size).toBe(1000);
  });

  it("un jeton tiré est toujours accepté par le hash", () => {
    for (let i = 0; i < 100; i++) {
      expect(hashAccessToken(generateAccessToken())).not.toBeNull();
    }
  });
});

describe("hash d'un jeton", () => {
  it("SHA-256 en base64url : toujours le même pour le même jeton, jamais le jeton lui-même", () => {
    const token = "AbCdEfGhIjKlMnOpQrStUv";
    const hash = hashAccessToken(token);
    expect(hash).toBe(createHash("sha256").update(token).digest("base64url"));
    expect(hash).toBe(hashAccessToken(token));
    expect(hash).not.toContain(token);
    expect(hashAccessToken("AbCdEfGhIjKlMnOpQrStUw")).not.toBe(hash);
  });

  it("texte qui ne peut pas être un jeton (vide, mal formé, très long) : null", () => {
    for (const text of [
      "",
      "court",
      "x".repeat(129),
      "x".repeat(10_000),
      "avec espace et accents é",
      "../../etc",
      "a%2Fb".repeat(5),
      "AbCdEfGhIjKlMnOpQrStUv\n",
      "AbCdEfGhIjKlMnOpQrSt+/",
    ]) {
      expect(hashAccessToken(text), text).toBeNull();
    }
  });
});

describe("findAccessLinkAppointment sans base", () => {
  it("ne renvoie que l'identifiant du rendez-vous, et rien si l'usage ou la date ne conviennent pas", async () => {
    const link = { purpose: "MANAGE", expiresAt: new Date("2027-01-10T11:30:00Z"), appointmentId: "rdv-1" };
    const db = { accessLink: { findUnique: async () => link } } as unknown as DbClient;
    const now = new Date("2027-01-10T10:00:00Z");
    expect(await findAccessLinkAppointment(db, "hash", "MANAGE", now)).toEqual({ appointmentId: "rdv-1" });
    expect(await findAccessLinkAppointment(db, "hash", "JOIN_VIDEO", now)).toBeNull();
    expect(await findAccessLinkAppointment(db, "hash", "MANAGE", link.expiresAt)).toBeNull();
  });
});
