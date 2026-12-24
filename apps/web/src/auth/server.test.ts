import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { FakeEmailSender, ResendEmailSender } from "@rdv/integrations";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getEmailSender } from "./server";

// Ticket 012-a : `getEmailSender` suit `EMAIL_MODE`. Rien ne part : seul le faux envoie ici.

const shared = globalThis as { rdvEmailSender?: unknown };

describe("service d'e-mail du site (EMAIL_MODE)", () => {
  beforeEach(() => {
    delete shared.rdvEmailSender;
    for (const name of ["EMAIL_MODE", "RESEND_API_KEY", "EMAIL_FROM", "FAKE_EMAIL_OUTBOX_DIR"]) {
      vi.stubEnv(name, undefined);
    }
  });
  afterEach(() => {
    delete shared.rdvEmailSender;
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("sans réglage : le faux, qui dépose l'e-mail dans FAKE_EMAIL_OUTBOX_DIR ; un seul service partagé", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const directory = mkdtempSync(path.join(tmpdir(), "rdv-outbox-"));
    try {
      vi.stubEnv("FAKE_EMAIL_OUTBOX_DIR", directory);
      const sender = getEmailSender();
      expect(sender).toBeInstanceOf(FakeEmailSender);
      expect(getEmailSender()).toBe(sender);
      await sender.send({ to: "nadia@example.com", locale: "fr", subject: "Objet", text: "Corps" });
      expect(readdirSync(directory)).toHaveLength(1);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("EMAIL_MODE=real : Resend avec les deux réglages, sinon une erreur qui nomme le manquant", () => {
    vi.stubEnv("EMAIL_MODE", "real");
    vi.stubEnv("RESEND_API_KEY", "cle-factice-de-test");
    expect(() => getEmailSender()).toThrow("EMAIL_MODE=real exige EMAIL_FROM.");
    vi.stubEnv("EMAIL_FROM", "Rendo <codes@example.com>");
    expect(getEmailSender()).toBeInstanceOf(ResendEmailSender);
  });
});
