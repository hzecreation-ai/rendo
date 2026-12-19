import { describe, expect, it } from "vitest";
import { generateVapidKeyPair, readVapidConfig } from "./vapid-keys";

// Ticket 024 (avis de l'architecte, partie 3.1) : clés de test tirées ici, jamais écrites nulle part.
const SITE = "https://rendo.example";

describe("clés VAPID", () => {
  it("sans clés : notifications non disponibles", () => {
    expect(readVapidConfig({ publicKey: undefined, privateKey: undefined, subject: SITE })).toEqual({
      ok: false,
      problem: "MISSING",
    });
    expect(readVapidConfig({ publicKey: " ", privateKey: "x", subject: SITE })).toMatchObject({
      problem: "MISSING",
    });
  });

  it("lit une paire juste (espaces autour tolérés) ; le contact est l'adresse du site", () => {
    const keys = generateVapidKeyPair();
    expect(
      readVapidConfig({
        publicKey: ` ${keys.publicKey}\n`,
        privateKey: keys.privateKey,
        subject: `${SITE}/`,
      }),
    ).toEqual({ ok: true, config: { ...keys, subject: SITE } });
  });

  it("refuse une clé mal formée ou une paire qui ne va pas ensemble", () => {
    const keys = generateVapidKeyPair();
    const other = generateVapidKeyPair();
    expect(readVapidConfig({ publicKey: keys.publicKey, privateKey: "abc", subject: SITE })).toMatchObject({
      problem: "MALFORMED",
    });
    expect(
      readVapidConfig({ publicKey: keys.privateKey, privateKey: keys.privateKey, subject: SITE }),
    ).toMatchObject({ problem: "MALFORMED" });
    expect(
      readVapidConfig({ publicKey: other.publicKey, privateKey: keys.privateKey, subject: SITE }),
    ).toMatchObject({ problem: "MISMATCH" });
  });

  it("refuse une adresse de site qui n'est pas en https (sauf envois simulés)", () => {
    const keys = generateVapidKeyPair();
    expect(readVapidConfig({ ...keys, subject: "http://localhost:3100" })).toMatchObject({
      problem: "BAD_SUBJECT",
    });
    expect(readVapidConfig({ ...keys, subject: "https://localhost" })).toMatchObject({
      problem: "BAD_SUBJECT",
    });
    expect(
      readVapidConfig({ ...keys, subject: "http://localhost:3100", isHttpsSubjectRequired: false }),
    ).toMatchObject({ ok: true });
  });

  it("la clé privée tirée fait toujours 32 octets", () => {
    for (let index = 0; index < 50; index++) {
      expect(Buffer.from(generateVapidKeyPair().privateKey, "base64url")).toHaveLength(32);
    }
  });
});
