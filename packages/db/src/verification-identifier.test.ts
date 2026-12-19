import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verificationIdentifierHasher } from "./verification-identifier";

// Ticket 027-a (ADR 005, complément 3) : le numéro n'est jamais rangé en clair dans `Verification.identifier`.
const ENV = { BETTER_AUTH_SECRET: "secret-de-test-seulement" };
const OTP = "phone-number-otp-+212612345678";
const hashOf = (identifier: string, env: Record<string, string | undefined> = ENV) =>
  verificationIdentifierHasher(env).hash(identifier);

describe("empreinte des identifiants de vérification", () => {
  it("même entrée, même empreinte (le plugin la recalcule pour retrouver le code)", async () => {
    expect(await hashOf(OTP)).toBe(await hashOf(OTP));
  });

  it("l'empreinte ne contient ni l'identifiant ni le numéro", async () => {
    const digest = await hashOf(OTP);
    expect(digest).not.toBe(OTP);
    expect(digest).not.toContain("212612345678");
    expect(digest).not.toContain("612345678");
    expect(digest).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("valeur figée (BUG-019) : même empreinte qu'au ticket 027-a, quand la fonction était dans `apps/web`", async () => {
    // Valeur calculée avec la version du 027-a (`apps/web/src/auth/verification-identifier.ts` sur `develop`) : si
    // elle change, les codes rangés par le site ne sont plus retrouvés par l'effacement des comptes.
    expect(await hashOf(OTP)).toBe("PYjTxeTYU0yWgud-boaReZ_5fLPymVZk5_lWdFz6wyQ");
  });

  it("deux numéros, deux empreintes ; le préfixe compte aussi", async () => {
    expect(await hashOf(OTP)).not.toBe(await hashOf("phone-number-otp-+212612345679"));
    expect(await hashOf(OTP)).not.toBe(await hashOf("phone-number-reset-+212612345678"));
  });

  it("liée au secret, avec une clé réservée à cet usage (différente de celle des limites)", async () => {
    const digest = await hashOf(OTP);
    expect(digest).not.toBe(await hashOf(OTP, { BETTER_AUTH_SECRET: "autre-secret" }));
    expect(digest).not.toBe(createHmac("sha256", ENV.BETTER_AUTH_SECRET).update(OTP).digest("base64url"));
  });

  it("sans secret : clé locale hors production, refus en production", async () => {
    expect(await hashOf(OTP, { NODE_ENV: "test" })).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(() => verificationIdentifierHasher({ NODE_ENV: "production" })).toThrow("BETTER_AUTH_SECRET");
  });
});
