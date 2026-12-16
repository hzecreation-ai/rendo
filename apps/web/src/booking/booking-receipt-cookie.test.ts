import { describe, expect, it } from "vitest";
import {
  BOOKING_RECEIPT_TTL_MS,
  bookingReceiptCookieOptions,
  createBookingReceipt,
  readBookingReceipt,
} from "./booking-receipt-cookie";

const ID = "6f1c1d2e-3a4b-4c5d-8e6f-7a8b9c0d1e2f";
const SECRET = "secret-de-test";
const NOW = new Date("2026-12-16T09:00:00Z");

describe("témoin de réservation de C3 (ticket 015, CA7 ter)", () => {
  it("rend l'identifiant du rendez-vous pendant une heure, puis plus rien", () => {
    const value = createBookingReceipt(ID, NOW, SECRET);
    expect(readBookingReceipt(value, NOW, SECRET)).toBe(ID);
    expect(readBookingReceipt(value, new Date(NOW.getTime() + BOOKING_RECEIPT_TTL_MS - 1), SECRET)).toBe(ID);
    expect(readBookingReceipt(value, new Date(NOW.getTime() + BOOKING_RECEIPT_TTL_MS), SECRET)).toBeNull();
    expect(BOOKING_RECEIPT_TTL_MS).toBe(60 * 60 * 1000);
  });

  it("ne contient ni nom ni numéro : seulement l'identifiant, l'heure de fin et la signature", () => {
    const [id, expiresAt, signature, ...rest] = createBookingReceipt(ID, NOW, SECRET).split(".");
    expect(rest).toEqual([]);
    expect(id).toBe(ID);
    expect(Number(expiresAt)).toBe(NOW.getTime() + BOOKING_RECEIPT_TTL_MS);
    expect(signature).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("refuse un témoin absent, abîmé, faux, d'une autre clé, ou dont l'heure ou l'identifiant ont été changés", () => {
    const value = createBookingReceipt(ID, NOW, SECRET);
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
      expect(readBookingReceipt(candidate, NOW, SECRET), String(candidate)).toBeNull();
    }
    expect(readBookingReceipt(value, NOW, "une-autre-cle")).toBeNull();
  });

  it("réglages : HttpOnly, SameSite=Lax, limité aux pages du professionnel, sans durée, Secure en HTTPS", () => {
    expect(bookingReceiptCookieOptions("nadia-tazi", true)).toEqual({
      httpOnly: true,
      sameSite: "lax",
      path: "/nadia-tazi",
      secure: true,
    });
    expect(bookingReceiptCookieOptions("nadia-tazi", false).secure).toBe(false);
  });
});
