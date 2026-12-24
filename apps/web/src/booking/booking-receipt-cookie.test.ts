import { describe, expect, it } from "vitest";
import {
  BOOKING_RECEIPT,
  LOGIN_PREFILL,
  LOGIN_PREFILL_COOKIE,
  LOGIN_PREFILL_COOKIE_TO_DELETE,
  bookingReceiptCookieOptions,
  createSignedReceipt,
  loginPrefillCookieOptions,
  readSignedReceipt,
} from "./booking-receipt-cookie";

const ID = "6f1c1d2e-3a4b-4c5d-8e6f-7a8b9c0d1e2f";
const SECRET = "secret-de-test";
const NOW = new Date("2026-12-16T09:00:00Z");

describe.each([
  { name: "témoin de réservation de C3 (ticket 015, CA7 ter)", kind: BOOKING_RECEIPT, minutes: 60 },
  { name: "témoin de préremplissage de C6 (ticket 027-x, CA4)", kind: LOGIN_PREFILL, minutes: 10 },
])("$name", ({ kind, minutes }) => {
  it(`rend l'identifiant du rendez-vous pendant ${minutes} minutes, puis plus rien`, () => {
    const value = createSignedReceipt(kind, ID, NOW, SECRET);
    const endMs = NOW.getTime() + minutes * 60 * 1000;
    expect(readSignedReceipt(kind, value, NOW, SECRET)).toBe(ID);
    expect(readSignedReceipt(kind, value, new Date(endMs - 1), SECRET)).toBe(ID);
    expect(readSignedReceipt(kind, value, new Date(endMs), SECRET)).toBeNull();
  });

  it("ne contient ni nom ni numéro : seulement l'identifiant, l'heure de fin et la signature", () => {
    const [id, expiresAt, signature, ...rest] = createSignedReceipt(kind, ID, NOW, SECRET).split(".");
    expect(rest).toEqual([]);
    expect(id).toBe(ID);
    expect(Number(expiresAt)).toBe(NOW.getTime() + minutes * 60 * 1000);
    expect(signature).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("refuse un témoin absent, abîmé, faux, d'une autre clé, ou dont l'heure ou l'identifiant ont été changés", () => {
    const value = createSignedReceipt(kind, ID, NOW, SECRET);
    const [, expiresAt, signature] = value.split(".");
    const otherId = "00000000-0000-4000-8000-000000000000";
    for (const candidate of [
      undefined,
      "",
      "n'importe quoi",
      `${otherId}.${expiresAt}.${signature}`,
      `${ID}.${Number(expiresAt) + 3_600_000}.${signature}`,
      `${ID}.${expiresAt}.${signature?.slice(0, -1)}A`,
      `${ID}.${expiresAt}`,
      `${value}.en-trop`,
    ]) {
      expect(readSignedReceipt(kind, candidate, NOW, SECRET), String(candidate)).toBeNull();
    }
    expect(readSignedReceipt(kind, value, NOW, "une-autre-cle")).toBeNull();
  });
});

describe("témoins non interchangeables (ticket 027-x, CA4)", () => {
  it("une signature d'une sorte ne vaut jamais pour l'autre", () => {
    const booking = createSignedReceipt(BOOKING_RECEIPT, ID, NOW, SECRET);
    const prefill = createSignedReceipt(LOGIN_PREFILL, ID, NOW, SECRET);
    expect(readSignedReceipt(LOGIN_PREFILL, booking, NOW, SECRET)).toBeNull();
    expect(readSignedReceipt(BOOKING_RECEIPT, prefill, NOW, SECRET)).toBeNull();
  });

  it("préfixes de clé fixés : un témoin déjà posé reste lisible après une mise en ligne", () => {
    expect(BOOKING_RECEIPT.keyPrefix).toBe("booking-receipt:");
    expect(LOGIN_PREFILL.keyPrefix).toBe("login-prefill:");
  });
});

describe("réglages des témoins", () => {
  it("réservation : HttpOnly, SameSite=Lax, limité aux pages du professionnel, une heure, Secure en HTTPS", () => {
    expect(bookingReceiptCookieOptions("nadia-tazi", true)).toEqual({
      httpOnly: true,
      sameSite: "lax",
      path: "/nadia-tazi",
      secure: true,
      maxAge: 3600,
    });
    expect(bookingReceiptCookieOptions("nadia-tazi", false).secure).toBe(false);
  });

  it("préremplissage : HttpOnly, SameSite=Lax, limité à /connexion, 10 minutes, Secure en HTTPS", () => {
    expect(loginPrefillCookieOptions(true)).toEqual({
      httpOnly: true,
      sameSite: "lax",
      path: "/connexion",
      secure: true,
      maxAge: 600,
    });
    expect(loginPrefillCookieOptions(false).secure).toBe(false);
    // Un cookie ne s'efface qu'avec le nom et le chemin qui l'ont posé.
    expect(LOGIN_PREFILL_COOKIE).toBe("rdv_login_prefill");
    expect(LOGIN_PREFILL_COOKIE_TO_DELETE).toEqual({ name: "rdv_login_prefill", path: "/connexion" });
  });
});
