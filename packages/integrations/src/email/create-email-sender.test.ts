import { afterEach, describe, expect, it, vi } from "vitest";
import { createEmailSender, readEmailMode } from "./create-email-sender";
import { FakeEmailSender } from "./fake-email-sender";
import { ResendEmailSender } from "./resend-email-sender";

const API_KEY = "cle-factice-de-test";
const FROM = "Rendo <codes@example.com>";

describe("choix du service d'e-mail (EMAIL_MODE)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([undefined, "", "  ", "fake"])("EMAIL_MODE = %j : le faux", (mode) => {
    expect(createEmailSender({ mode })).toBeInstanceOf(FakeEmailSender);
  });

  it("sans configuration, c'est le faux", () => {
    expect(createEmailSender()).toBeInstanceOf(FakeEmailSender);
  });

  it("en mode fake, même avec une clé, aucun appel réseau, et les réglages du faux sont suivis", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const lines: string[] = [];
    const sender = createEmailSender({
      mode: "fake",
      apiKey: API_KEY,
      from: FROM,
      fake: { log: (line) => lines.push(line) },
    });
    await sender.send({ to: "nadia@example.com", locale: "fr", subject: "Objet", text: "Corps" });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(lines).toHaveLength(1);
  });

  it("en mode real, le vrai service", () => {
    expect(createEmailSender({ mode: "real", apiKey: API_KEY, from: FROM })).toBeInstanceOf(
      ResendEmailSender,
    );
  });

  it.each([
    ["la clé", { from: FROM }, "EMAIL_MODE=real exige RESEND_API_KEY."],
    ["une clé vide", { apiKey: "  ", from: FROM }, "EMAIL_MODE=real exige RESEND_API_KEY."],
    ["l'expéditeur", { apiKey: API_KEY }, "EMAIL_MODE=real exige EMAIL_FROM."],
    ["les deux", {}, "EMAIL_MODE=real exige RESEND_API_KEY et EMAIL_FROM."],
  ])("en mode real sans %s : l'erreur nomme le réglage, jamais une valeur", (_missing, config, expected) => {
    expect(() => createEmailSender({ mode: "real", ...config })).toThrow(new Error(expected));
  });

  it("refuse une valeur inconnue plutôt que de deviner, sans la recopier", () => {
    expect(readEmailMode(" real ")).toBe("real");
    for (const value of ["REAL", "vrai", API_KEY]) {
      expect(() => readEmailMode(value)).toThrow(
        new Error("EMAIL_MODE inconnu (valeurs possibles : fake, real)."),
      );
    }
  });
});
