import { afterEach, describe, expect, it, vi } from "vitest";
import { CloudApiWhatsAppClient } from "./cloud-api-whatsapp-client";
import { createWhatsAppClient, readWhatsAppMode } from "./create-whatsapp-client";
import { FakeWhatsAppClient } from "./fake-whatsapp-client";

describe("choix du client WhatsApp (WHATSAPP_MODE)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("sans réglage, c'est le faux", () => {
    expect(createWhatsAppClient()).toBeInstanceOf(FakeWhatsAppClient);
    expect(createWhatsAppClient({ mode: "" })).toBeInstanceOf(FakeWhatsAppClient);
  });

  it("en mode fake, même avec des clés, aucun appel réseau vers Meta n'est possible", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const client = createWhatsAppClient({
      mode: "fake",
      accessToken: "jeton",
      phoneNumberId: "123",
      fake: { log: () => {} },
    });
    expect(client).toBeInstanceOf(FakeWhatsAppClient);
    await client.sendTemplate({
      to: "+212612345678",
      templateName: "rappel_sur_place",
      language: "fr",
      bodyVariables: [],
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("en mode real, le vrai client, qui exige le jeton et l'identifiant du numéro", () => {
    expect(createWhatsAppClient({ mode: "real", accessToken: "jeton", phoneNumberId: "123" })).toBeInstanceOf(
      CloudApiWhatsAppClient,
    );
  });

  // Ticket 027-y : l'erreur nomme seulement ce qui manque, et ne recopie aucune valeur.
  it.each([
    [{}, "WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID"],
    [{ accessToken: "", phoneNumberId: "123" }, "WHATSAPP_TOKEN"],
    [{ accessToken: "jeton" }, "WHATSAPP_PHONE_NUMBER_ID"],
  ])("en mode real avec %j, l'erreur nomme seulement %s", (keys, missing) => {
    expect(() => createWhatsAppClient({ mode: "real", ...keys })).toThrow(
      new Error(`WHATSAPP_MODE=real : réglage manquant ou vide : ${missing}.`),
    );
  });

  it("refuse une valeur inconnue plutôt que de deviner", () => {
    expect(readWhatsAppMode(" real ")).toBe("real");
    for (const value of ["REAL", "vrai", "jeton-colle-par-erreur"]) {
      expect(() => readWhatsAppMode(value)).toThrow(
        new Error("WHATSAPP_MODE inconnu (valeurs possibles : fake, real)."),
      );
    }
  });
});
