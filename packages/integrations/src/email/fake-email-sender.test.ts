import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EmailSendError, maskEmailAddress } from "./email-sender";
import { FakeEmailSender, outboxFileName } from "./fake-email-sender";

const message = {
  to: "nadia.tazi@example.com",
  subject: "Votre code de connexion\u00A0: 482915",
  text: "Bonjour,\nVoici votre code : 482915",
};

describe("faux service d'e-mail", () => {
  const directories: string[] = [];
  afterEach(() => {
    for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
    vi.unstubAllGlobals();
  });

  it("garde le message et écrit l'objet (avec le code) dans le journal, adresse masquée", async () => {
    const lines: string[] = [];
    const sender = new FakeEmailSender({ log: (line) => lines.push(line) });
    await sender.send(message);
    expect(sender.sentMessages).toEqual([message]);
    expect(sender.lastMessageTo("nadia.tazi@example.com")).toEqual(message);
    expect(lines).toEqual(["[e-mail factice] à n••••@example.com : Votre code de connexion\u00A0: 482915"]);
    expect(lines.join("")).not.toContain("nadia.tazi");
  });

  it("n'appelle jamais le réseau", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    await new FakeEmailSender({ log: () => {} }).send(message);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("dépose le dernier e-mail de chaque destinataire dans le dossier demandé", async () => {
    const directory = mkdtempSync(path.join(tmpdir(), "rdv-outbox-"));
    directories.push(directory);
    const sender = new FakeEmailSender({ log: () => {}, outboxDirectory: directory });
    await sender.send(message);
    await sender.send({ ...message, subject: "Votre code de connexion\u00A0: 111111" });
    const stored = JSON.parse(readFileSync(path.join(directory, outboxFileName(message.to)), "utf8"));
    expect(stored.subject).toBe("Votre code de connexion\u00A0: 111111");
  });

  it("simule un envoi refusé", async () => {
    const sender = new FakeEmailSender({ log: () => {}, shouldFail: true });
    await expect(sender.send(message)).rejects.toBeInstanceOf(EmailSendError);
    expect(sender.sentMessages).toEqual([]);
  });
});

describe("adresse masquée dans les journaux", () => {
  it.each([
    ["nadia.tazi@example.com", "n••••@example.com"],
    ["a@b.ma", "a••••@b.ma"],
    ["sans-arobase", "•••"],
    ["@example.com", "•••"],
  ])("%s → %s", (email, expected) => {
    expect(maskEmailAddress(email)).toBe(expected);
  });
});
