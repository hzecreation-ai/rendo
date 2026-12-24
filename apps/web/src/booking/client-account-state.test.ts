import { describe, expect, it } from "vitest";
import { clientAccountStateOf } from "./client-account-state";

// Ticket 027-x, CA2 et CA6 : ce que C3 dit du compte client.
const BOOKED = "+212612345678";

describe("clientAccountStateOf", () => {
  it("sans session : la proposition de compte", () => {
    expect(clientAccountStateOf(null, BOOKED)).toBe("OFFER");
  });

  it("connecté : même numéro, autre numéro, aucun numéro prouvé", () => {
    expect(clientAccountStateOf({ provenPhoneE164: BOOKED }, BOOKED)).toBe("IN_ACCOUNT");
    expect(clientAccountStateOf({ provenPhoneE164: "+212698765432" }, BOOKED)).toBe("OTHER_NUMBER");
    expect(clientAccountStateOf({ provenPhoneE164: null }, BOOKED)).toBe("NONE");
  });
});
