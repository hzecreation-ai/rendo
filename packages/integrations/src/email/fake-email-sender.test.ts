import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EmailSendError, isUndeliverableEmailAddress, maskEmailAddress } from "./email-sender";
import { FakeEmailSender, outboxFileName } from "./fake-email-sender";

const message = {
  locale: "fr" as const,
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

  it("ticket 027-a : refuse une adresse en .invalid (compte créé par numéro), sans rien garder", async () => {
    const lines: string[] = [];
    const sender = new FakeEmailSender({ log: (line) => lines.push(line) });
    for (const to of [
      "u-0b8f1c2e-1111-4222-8333-944455556666@rendo.invalid",
      "X@Rendo.INVALID",
      "a@b.invalid.",
    ]) {
      await expect(sender.send({ ...message, to })).rejects.toBeInstanceOf(EmailSendError);
    }
    expect(sender.sentMessages).toEqual([]);
    expect(lines).toEqual([]);
    expect(isUndeliverableEmailAddress("nadia@invalid.example.com")).toBe(false);
    expect(isUndeliverableEmailAddress("nadia@example.com")).toBe(false);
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

  it("059-d, CA4 : même clé d'idempotence deux fois, un seul e-mail ; autre contenu refusé ; sans clé, rien ne change", async () => {
    const sender = new FakeEmailSender({ log: () => {} });
    await sender.send({ ...message, idempotencyKey: "cle-1" });
    await sender.send({ ...message, idempotencyKey: "cle-1" });
    expect(sender.sentMessages).toHaveLength(1);
    await expect(
      sender.send({ ...message, text: "Autre texte", idempotencyKey: "cle-1" }),
    ).rejects.toMatchObject({ kind: "REJECTED" });
    await sender.send({ ...message, idempotencyKey: "cle-2" });
    await sender.send(message);
    await sender.send(message);
    expect(sender.sentMessages).toHaveLength(4);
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
