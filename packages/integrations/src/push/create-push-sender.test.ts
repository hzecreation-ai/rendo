import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createPushSetup, readPushMode } from "./create-push-sender";
import { FakePushSender } from "./fake-push-sender";
import { generateVapidKeyPair } from "./vapid-keys";
import { WebPushSender } from "./web-push-sender";

// Ticket 024 : sans clés, pas de notifications (le site reste utilisable) ; le faux seulement sur demande.
describe("choix de l'envoi des notifications", () => {
  it("PUSH_MODE : absent = vrai envoi, « fake » = faux, le reste refusé", () => {
    expect(readPushMode(undefined)).toBe("real");
    expect(readPushMode(" fake ")).toBe("fake");
    expect(readPushMode("faux")).toBeNull();
  });

  it("sans clés : aucun envoi, aucune clé publique", () => {
    expect(createPushSetup({ siteOrigin: "https://rendo.example" })).toMatchObject({
      sender: null,
      publicKey: null,
      vapid: { ok: false, problem: "MISSING" },
    });
  });

  it("PUSH_MODE inconnu, même avec de bonnes clés : pas de notifications, sans erreur levée (QA du 024)", () => {
    const keys = generateVapidKeyPair();
    expect(createPushSetup({ ...keys, mode: "faux", siteOrigin: "https://rendo.example" })).toEqual({
      sender: null,
      publicKey: null,
      vapid: { ok: false, problem: "BAD_MODE" },
    });
  });

  it("clés justes : vrai envoi par web-push, clé publique donnée au navigateur", () => {
    const keys = generateVapidKeyPair();
    const setup = createPushSetup({ ...keys, siteOrigin: "https://rendo.example" });
    expect(setup.sender).toBeInstanceOf(WebPushSender);
    expect(setup.publicKey).toBe(keys.publicKey);
  });

  it("vrai envoi refusé si le site n'est pas en https ; le faux l'accepte (tests de bout en bout)", () => {
    const keys = generateVapidKeyPair();
    expect(createPushSetup({ ...keys, siteOrigin: "http://localhost:3100" }).sender).toBeNull();
    expect(
      createPushSetup({ ...keys, mode: "fake", siteOrigin: "http://localhost:3100" }).sender,
    ).toBeInstanceOf(FakePushSender);
  });
});

describe("faux envoi", () => {
  const target = { endpoint: "https://fcm.googleapis.com/fcm/send/a", p256dh: "p", auth: "a" };
  const message = { title: "Titre", body: "Karim · mardi", url: "/pro/rendez-vous/x", tag: "x", lang: "fr" };

  it("garde la notification, écrit seulement l'étiquette au journal, dépose un fichier au besoin", async () => {
    const lines: string[] = [];
    const outboxDirectory = mkdtempSync(path.join(tmpdir(), "rdv-push-"));
    const sender = new FakePushSender({ log: (line) => lines.push(line), outboxDirectory });
    expect(await sender.send(target, message, { topic: "x" })).toEqual({ kind: "SENT" });
    expect(sender.sentPushes).toEqual([{ target, message, topic: "x" }]);
    expect(lines).toEqual(["[notification factice] x (fr)"]);
    const files = readdirSync(outboxDirectory);
    expect(files).toHaveLength(1);
    expect(JSON.parse(readFileSync(path.join(outboxDirectory, files[0]!), "utf8"))).toMatchObject({
      message,
    });
  });

  it("simule un appareil expiré ou en panne", async () => {
    const sender = new FakePushSender({ log: () => undefined });
    sender.expireEndpoint(target.endpoint);
    expect(await sender.send(target, message, { topic: "x" })).toEqual({ kind: "EXPIRED", statusCode: 410 });
    const other = { ...target, endpoint: "https://fcm.googleapis.com/fcm/send/b" };
    sender.failEndpoint(other.endpoint);
    expect(await sender.send(other, message, { topic: "x" })).toEqual({ kind: "FAILED", statusCode: 500 });
    expect(sender.sentPushes).toEqual([]);
  });
});
