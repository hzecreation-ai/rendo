import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readCurrentBookingReceipt } from "./booking-receipt";
import { BOOKING_RECEIPT, createSignedReceipt } from "./booking-receipt-cookie";

// Ticket 027-x, recette PO, R3 : le serveur refuse un témoin de plus d'une heure, même si le navigateur l'a gardé.
const mocks = vi.hoisted(() => ({ findBookingReceipt: vi.fn(), getCookie: vi.fn() }));

vi.mock("@rdv/db", () => ({ getDb: () => ({}), findBookingReceipt: mocks.findBookingReceipt }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: mocks.getCookie }) }));

const ID = "6f1c1d2e-3a4b-4c5d-8e6f-7a8b9c0d1e2f";
const SECRET = "secret-de-test";
const BOOKED_AT = new Date("2026-12-24T09:00:00Z");
const HOUR_MS = 60 * 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("BETTER_AUTH_SECRET", SECRET);
  mocks.findBookingReceipt.mockResolvedValue({ phoneE164: "+212612345678" });
  mocks.getCookie.mockReturnValue({ value: createSignedReceipt(BOOKING_RECEIPT, ID, BOOKED_AT, SECRET) });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("readCurrentBookingReceipt", () => {
  it("rend la réservation jusqu'à une heure", async () => {
    vi.setSystemTime(BOOKED_AT.getTime() + HOUR_MS - 1);
    expect(await readCurrentBookingReceipt("pro-1")).toEqual({ phoneE164: "+212612345678" });
    expect(mocks.findBookingReceipt).toHaveBeenCalledWith({}, "pro-1", ID);
  });

  it("cookie gardé plus d'une heure par le navigateur : refusé, la base n'est pas lue", async () => {
    vi.setSystemTime(BOOKED_AT.getTime() + HOUR_MS);
    expect(await readCurrentBookingReceipt("pro-1")).toBeNull();
    expect(mocks.findBookingReceipt).not.toHaveBeenCalled();
  });
});
