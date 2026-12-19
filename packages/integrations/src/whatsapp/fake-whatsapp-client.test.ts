import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FakeWhatsAppClient, whatsAppFailureFileName, whatsAppOutboxFileName } from "./fake-whatsapp-client";
import {
  WHATSAPP_SEND_ERROR_KINDS,
  WhatsAppSendError,
  type WhatsAppTemplateMessage,
} from "./whatsapp-client";

const reminder: WhatsAppTemplateMessage = {
  to: "+212612345678",
  templateName: "rappel_sur_place",
  language: "fr",
  bodyVariables: ["Nadia Tazi", "jeudi 17 décembre", "10 h 30"],
};

describe("faux client WhatsApp", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("garde le message, rend un identifiant et écrit un résumé au numéro masqué", async () => {
    const lines: string[] = [];
    const client = new FakeWhatsAppClient({ log: (line) => lines.push(line) });
    const result = await client.sendTemplate(reminder);
    expect(result).toEqual({ messageId: "wamid.FAKE-1" });
    expect(client.sentMessages).toEqual([{ ...reminder, messageId: "wamid.FAKE-1" }]);
    expect(client.lastMessageTo("+212612345678")?.messageId).toBe("wamid.FAKE-1");
    expect(lines).toEqual(["[WhatsApp factice] modèle rappel_sur_place (fr) à +2126••••78 : wamid.FAKE-1"]);
  });

  it("n'écrit dans le journal ni le numéro entier, ni les variables, ni le jeton du lien", async () => {
    const lines: string[] = [];
    const client = new FakeWhatsAppClient({ log: (line) => lines.push(line) });
    await client.sendTemplate({ ...reminder, urlButton: { index: 2, value: "jeton-secret-du-lien" } });
    const journal = lines.join("\n");
    expect(journal).not.toContain("612345678");
    expect(journal).not.toContain("Nadia");
    expect(journal).not.toContain("jeton-secret-du-lien");
  });

  it("rend un identifiant différent à chaque envoi", async () => {
    const client = new FakeWhatsAppClient({ log: () => {} });
    const first = await client.sendTemplate(reminder);
    const second = await client.sendTemplate({ ...reminder, to: "+33612345678" });
    expect(first.messageId).not.toBe(second.messageId);
    expect(client.lastMessageTo("+33612345678")?.messageId).toBe(second.messageId);
    expect(client.lastMessageTo("+212600000000")).toBeUndefined();
  });

  it("garde intactes les variables en arabe et un nom très long", async () => {
    const client = new FakeWhatsAppClient({ log: () => {} });
    const longName = "عبد الرحمن بن محمد ".repeat(20).trim();
    const message: WhatsAppTemplateMessage = {
      ...reminder,
      language: "ar",
      bodyVariables: { professional_name: longName, date: "الخميس 17 دجنبر", time: "10:30" },
    };
    await client.sendTemplate(message);
    expect(client.sentMessages[0]).toMatchObject(message);
  });

  it("n'appelle jamais le réseau", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    await new FakeWhatsAppClient({ log: () => {} }).sendTemplate(reminder);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it.each(WHATSAPP_SEND_ERROR_KINDS)("simule l'erreur %s à chaque envoi, sans rien garder", async (kind) => {
    const client = new FakeWhatsAppClient({ log: () => {}, failWith: kind });
    const error = await client.sendTemplate(reminder).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(WhatsAppSendError);
    expect(error).toMatchObject({ kind, isTimeout: false });
    expect((error as Error).message).not.toContain("612345678");
    expect(client.sentMessages).toEqual([]);
  });

  it("simule une erreur pour le prochain envoi seulement, puis envoie normalement", async () => {
    const client = new FakeWhatsAppClient({ log: () => {} });
    client.failNextSendWith("RATE_LIMITED");
    client.failNextSendWith("NOT_ON_WHATSAPP");
    await expect(client.sendTemplate(reminder)).rejects.toMatchObject({
      kind: "RATE_LIMITED",
      isRetryable: true,
    });
    await expect(client.sendTemplate(reminder)).rejects.toMatchObject({
      kind: "NOT_ON_WHATSAPP",
      isRetryable: false,
    });
    await expect(client.sendTemplate(reminder)).resolves.toEqual({ messageId: "wamid.FAKE-1" });
  });

  it("préfixe des identifiants réglable (un par passage de la tâche planifiée)", async () => {
    const client = new FakeWhatsAppClient({ log: () => {}, messageIdPrefix: "wamid.FAKE-run42-" });
    await expect(client.sendTemplate(reminder)).resolves.toEqual({ messageId: "wamid.FAKE-run42-1" });
  });

  it("erreurs simulées : issue connue (Meta a répondu par un code)", async () => {
    const client = new FakeWhatsAppClient({ log: () => {}, failWith: "UNAVAILABLE" });
    await expect(client.sendTemplate(reminder)).rejects.toMatchObject({ isOutcomeUnknown: false });
  });

  it("simule un délai dépassé au prochain envoi : issue inconnue, rien de gardé", async () => {
    const client = new FakeWhatsAppClient({ log: () => {} });
    client.timeOutNextSend();
    await expect(client.sendTemplate(reminder)).rejects.toMatchObject({
      kind: "UNAVAILABLE",
      isTimeout: true,
      isOutcomeUnknown: true,
    });
    expect(client.sentMessages).toEqual([]);
    await expect(client.sendTemplate(reminder)).resolves.toEqual({ messageId: "wamid.FAKE-1" });
  });
});

describe("dossier de dépôt du faux (tests de bout en bout, ticket 027-a)", () => {
  it("ajoute une ligne par message dans le fichier du numéro, variables comprises", async () => {
    const directory = mkdtempSync(path.join(tmpdir(), "rdv-wa-outbox-"));
    try {
      const client = new FakeWhatsAppClient({ log: () => {}, outboxDirectory: directory });
      const code = { ...reminder, templateName: "code_connexion", bodyVariables: ["482915"] };
      await client.sendTemplate(code);
      await client.sendTemplate({ ...code, bodyVariables: ["104377"] });
      const file = path.join(directory, whatsAppOutboxFileName("+212612345678"));
      const lines = readFileSync(file, "utf8")
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line));
      expect(lines.map((line) => line.bodyVariables[0])).toEqual(["482915", "104377"]);
      expect(lines[1]).toMatchObject({ templateName: "code_connexion", messageId: "wamid.FAKE-2" });
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("ticket 027-d : un fichier `.fail` fait échouer chaque envoi à ce numéro, et seulement à lui", async () => {
    const directory = mkdtempSync(path.join(tmpdir(), "rdv-wa-outbox-"));
    try {
      const client = new FakeWhatsAppClient({ log: () => {}, outboxDirectory: directory });
      writeFileSync(path.join(directory, whatsAppFailureFileName("+212612345678")), "NOT_ON_WHATSAPP\n");
      await expect(client.sendTemplate(reminder)).rejects.toMatchObject({ kind: "NOT_ON_WHATSAPP" });
      await expect(client.sendTemplate(reminder)).rejects.toMatchObject({ kind: "NOT_ON_WHATSAPP" });
      await expect(client.sendTemplate({ ...reminder, to: "+212612345679" })).resolves.toEqual({
        messageId: "wamid.FAKE-1",
      });
      // Genre inconnu (y compris un nom hérité d'un objet, comme `constructor`) : ignoré, l'envoi part.
      writeFileSync(path.join(directory, whatsAppFailureFileName("+212612345678")), "constructor");
      await expect(client.sendTemplate(reminder)).resolves.toEqual({ messageId: "wamid.FAKE-2" });
      writeFileSync(path.join(directory, whatsAppFailureFileName("+212612345678")), "AUTRE");
      await expect(client.sendTemplate(reminder)).resolves.toEqual({ messageId: "wamid.FAKE-3" });
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("nom du fichier : les chiffres du numéro seulement", () => {
    expect(whatsAppOutboxFileName("+212612345678")).toBe("212612345678.jsonl");
    expect(whatsAppOutboxFileName("+33 6 45")).toBe("33645.jsonl");
    expect(whatsAppFailureFileName("+212612345678")).toBe("212612345678.fail");
  });
});
