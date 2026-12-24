import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BOOKING_RECEIPT,
  LOGIN_PREFILL,
  createSignedReceipt,
  readSignedReceipt,
} from "../../../../booking/booking-receipt-cookie";
import { startClientAccountFromBookingAction } from "./actions";

// Ticket 027-x, CA3 : « Créer mon compte » de C3. Sans base ni réseau : lectures et cookies simulés.
const mocks = vi.hoisted(() => ({
  findBookingReceipt: vi.fn(),
  getVisibleProfessionalOfSlug: vi.fn(),
  getCookie: vi.fn(),
  setCookie: vi.fn(),
  deleteCookie: vi.fn(),
}));

vi.mock("@rdv/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getDb: () => ({}),
  findBookingReceipt: mocks.findBookingReceipt,
}));
vi.mock("../../../../server/request-professional", () => ({
  getVisibleProfessionalOfSlug: mocks.getVisibleProfessionalOfSlug,
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: mocks.getCookie, set: mocks.setCookie, delete: mocks.deleteCookie }),
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  redirect: (path: string) => {
    throw new Error(`REDIRECT ${path}`);
  },
}));

const ID = "6f1c1d2e-3a4b-4c5d-8e6f-7a8b9c0d1e2f";
const SECRET = "secret-de-test";
const TO_LOGIN = "REDIRECT /connexion?retour=%2Fmes-rendez-vous";

function withBookingCookie(value: string | undefined) {
  mocks.getCookie.mockImplementation((name: string) =>
    name === "rdv_booking" && value ? { name, value } : undefined,
  );
}

beforeEach(() => {
  vi.stubEnv("CLIENT_ACCOUNT_VISIBLE", "true");
  vi.stubEnv("BETTER_AUTH_SECRET", SECRET);
  vi.stubEnv("BETTER_AUTH_URL", "https://rendo.example");
  mocks.getVisibleProfessionalOfSlug.mockResolvedValue({ id: "pro-1", slug: "nadia-tazi" });
  mocks.findBookingReceipt.mockResolvedValue({ phoneE164: "+212612345678" });
  withBookingCookie(createSignedReceipt(BOOKING_RECEIPT, ID, new Date(), SECRET));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("startClientAccountFromBookingAction (ticket 027-x, CA3)", () => {
  it("interrupteur éteint : « introuvable », aucun témoin lu ni posé", async () => {
    vi.stubEnv("CLIENT_ACCOUNT_VISIBLE", "false");
    await expect(startClientAccountFromBookingAction("nadia-tazi")).rejects.toThrow("NOT_FOUND");
    expect(mocks.getCookie).not.toHaveBeenCalled();
    expect(mocks.setCookie).not.toHaveBeenCalled();
  });

  it("pose le témoin de préremplissage et ouvre C6, sans numéro dans l'adresse ni dans le témoin", async () => {
    await expect(startClientAccountFromBookingAction("nadia-tazi")).rejects.toThrow(TO_LOGIN);
    expect(mocks.findBookingReceipt).toHaveBeenCalledWith({}, "pro-1", ID);
    expect(mocks.setCookie).toHaveBeenCalledTimes(1);
    const [name, value, options] = mocks.setCookie.mock.calls[0] as [string, string, object];
    expect(name).toBe("rdv_login_prefill");
    expect(readSignedReceipt(LOGIN_PREFILL, value, new Date(), SECRET)).toBe(ID);
    expect(value).not.toContain("612345678");
    expect(options).toEqual({
      httpOnly: true,
      sameSite: "lax",
      path: "/connexion",
      secure: true,
      maxAge: 600,
    });
  });

  it.each([
    { name: "absent", value: () => undefined },
    { name: "faux", value: () => `${ID}.9999999999999.faux` },
    {
      name: "expiré",
      value: () => createSignedReceipt(BOOKING_RECEIPT, ID, new Date(Date.now() - 3_600_001), SECRET),
    },
  ])("témoin de réservation $name : C6 sans préremplissage, ancien témoin effacé", async ({ value }) => {
    withBookingCookie(value());
    await expect(startClientAccountFromBookingAction("nadia-tazi")).rejects.toThrow(TO_LOGIN);
    expect(mocks.setCookie).not.toHaveBeenCalled();
    expect(mocks.deleteCookie).toHaveBeenCalledExactlyOnceWith({
      name: "rdv_login_prefill",
      path: "/connexion",
    });
  });

  it("rendez-vous annulé, ou base injoignable : C6 sans préremplissage", async () => {
    mocks.findBookingReceipt.mockResolvedValue(null);
    await expect(startClientAccountFromBookingAction("nadia-tazi")).rejects.toThrow(TO_LOGIN);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.findBookingReceipt.mockRejectedValue(new TypeError("échec pour +212612345678"));
    await expect(startClientAccountFromBookingAction("nadia-tazi")).rejects.toThrow(TO_LOGIN);
    expect(mocks.setCookie).not.toHaveBeenCalled();
    expect(JSON.stringify(log.mock.calls)).not.toContain("+212");
    log.mockRestore();
  });
});
