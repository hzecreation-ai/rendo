import { describe, expect, it } from "vitest";
// Exemples recopiés tels quels de la documentation officielle de Meta le 2026-12-16 (voir `webhook-events.ts`).
import buttonReply from "./fixtures/button-reply.json";
import statusDeliveredWithoutPhone from "./fixtures/status-delivered-without-phone.json";
import statusFailed from "./fixtures/status-failed.json";
import statusSentWithoutContacts from "./fixtures/status-sent-without-contacts.json";
import statusSent from "./fixtures/status-sent.json";
import textMessageWithoutPhone from "./fixtures/text-message-without-phone.json";
import textMessage from "./fixtures/text-message.json";
import { parseWhatsAppWebhook } from "./webhook-events";

/** Copie profonde d'un exemple, modifiable sans toucher l'original. */
function copyOf<T>(value: T): T {
  return structuredClone(value);
}

describe("lecture d'un webhook WhatsApp : exemples officiels de Meta", () => {
  it("réponse par bouton : charge, libellé, message d'origine (context.id) et expéditeur", () => {
    expect(parseWhatsAppWebhook(buttonReply)).toEqual([
      {
        kind: "BUTTON_REPLY",
        eventId: "wamid.HBgLMTY1MDM4Nzk0MzkVAgASGBQzQUFERjg0NDEzNDdFODU3MUMxMAA=",
        messageId: "wamid.HBgLMTY1MDM4Nzk0MzkVAgASGBQzQUFERjg0NDEzNDdFODU3MUMxMAA=",
        contextMessageId: "wamid.HBgLMTQxMjU1NTA4MjkVAgASGBQzQUNCNjk5RDUwNUZGMUZEM0VBRAA=",
        payload: "Unsubscribe",
        text: "Unsubscribe",
        fromPhoneE164: "+16505551234",
        receivedAt: new Date(1750091045 * 1000),
      },
    ]);
  });

  it("statut « sent »", () => {
    expect(parseWhatsAppWebhook(statusSent)).toEqual([
      {
        kind: "STATUS",
        eventId: "wamid.HBgLMTY1MDM4Nzk0MzkVAgASGBQzQUFERjg0NDEzNDdFODU3MUMxMAA=:SENT",
        messageId: "wamid.HBgLMTY1MDM4Nzk0MzkVAgASGBQzQUFERjg0NDEzNDdFODU3MUMxMAA=",
        status: "SENT",
        occurredAt: new Date(1750030073 * 1000),
        errorCodes: [],
      },
    ]);
    expect(parseWhatsAppWebhook(statusSentWithoutContacts)).toMatchObject([
      { kind: "STATUS", status: "SENT" },
    ]);
  });

  it("statut « delivered », même sans numéro de destinataire (utilisateur avec nom d'utilisateur)", () => {
    expect(parseWhatsAppWebhook(statusDeliveredWithoutPhone)).toMatchObject([
      { kind: "STATUS", status: "DELIVERED", eventId: expect.stringMatching(/:DELIVERED$/) },
    ]);
  });

  it("statut « failed » avec le code d'erreur de Meta", () => {
    expect(parseWhatsAppWebhook(statusFailed)).toEqual([
      {
        kind: "STATUS",
        eventId: "wamid.HBgLMTY1MDM4Nzk0MzkVAgARGBI0QUQ2MjA4NEYyRkExNjMyREUA:FAILED",
        messageId: "wamid.HBgLMTY1MDM4Nzk0MzkVAgARGBI0QUQ2MjA4NEYyRkExNjMyREUA",
        status: "FAILED",
        occurredAt: new Date(1751142888 * 1000),
        errorCodes: [131049],
      },
    ]);
  });

  it("statut « read » (exemple « sent » officiel, statut remplacé : la page de Meta n'a pas d'exemple « read »)", () => {
    const payload = copyOf(statusSent);
    payload.entry[0]!.changes[0]!.value.statuses[0]!.status = "read";
    expect(parseWhatsAppWebhook(payload)).toMatchObject([{ kind: "STATUS", status: "READ" }]);
  });

  it("message libre : seulement la trace (identifiant, type, expéditeur), jamais le texte", () => {
    const events = parseWhatsAppWebhook(textMessage);
    expect(events).toEqual([
      {
        kind: "INBOUND_TEXT",
        eventId: "wamid.HBgLMTY1MDM4Nzk0MzkVAgASGBQzQTRBNjU5OUFFRTAzODEwMTQ0RgA=",
        messageId: "wamid.HBgLMTY1MDM4Nzk0MzkVAgASGBQzQTRBNjU5OUFFRTAzODEwMTQ0RgA=",
        messageType: "text",
        fromPhoneE164: "+16505551234",
        receivedAt: new Date(1749416383 * 1000),
      },
    ]);
    expect(JSON.stringify(events)).not.toContain("another color");
  });

  it("message libre sans numéro d'expéditeur", () => {
    expect(parseWhatsAppWebhook(textMessageWithoutPhone)).toMatchObject([
      { kind: "INBOUND_TEXT", fromPhoneE164: undefined },
    ]);
  });
});

describe("lecture d'un webhook WhatsApp : cas limites", () => {
  it("réponse en arabe : libellé gardé tel quel", () => {
    const payload = copyOf(buttonReply);
    payload.entry[0]!.changes[0]!.value.messages[0]!.button = { payload: "CANCEL", text: "أُلغي الموعد" };
    expect(parseWhatsAppWebhook(payload)).toMatchObject([
      { kind: "BUTTON_REPLY", payload: "CANCEL", text: "أُلغي الموعد" },
    ]);
  });

  it("bouton sans message d'origine : impossible à relier à un rappel, compté comme message libre", () => {
    const payload = copyOf(buttonReply) as { entry: { changes: { value: { messages: object[] } }[] }[] };
    const message = payload.entry[0]!.changes[0]!.value.messages[0] as Record<string, unknown>;
    delete message.context;
    expect(parseWhatsAppWebhook(payload)).toMatchObject([{ kind: "INBOUND_TEXT", messageType: "button" }]);
  });

  it("plusieurs entrées et changements : tous les événements, dans l'ordre", () => {
    const payload = {
      object: "whatsapp_business_account",
      entry: [...buttonReply.entry, ...statusSent.entry, ...statusFailed.entry],
    };
    expect(parseWhatsAppWebhook(payload).map((event) => event.kind)).toEqual([
      "BUTTON_REPLY",
      "STATUS",
      "STATUS",
    ]);
  });

  it("statut inconnu de la liste (« deleted ») : ignoré", () => {
    const payload = copyOf(statusSent);
    payload.entry[0]!.changes[0]!.value.statuses[0]!.status = "deleted";
    expect(parseWhatsAppWebhook(payload)).toEqual([]);
  });

  it("élément incomplet (sans identifiant, horodatage illisible ou hors limites) : ignoré, les autres gardés", () => {
    const payload = copyOf(statusSent) as unknown as {
      entry: { changes: { value: { statuses: Record<string, unknown>[] } }[] }[];
    };
    const statuses = payload.entry[0]!.changes[0]!.value.statuses;
    const valid = statuses[0]!;
    statuses.push(
      { ...valid, id: undefined },
      { ...valid, timestamp: "hier" },
      { ...valid, timestamp: "99999999999999" },
      { ...valid, status: "delivered" },
    );
    expect(parseWhatsAppWebhook(payload).map((event) => event.eventId)).toEqual([
      `${valid.id as string}:SENT`,
      `${valid.id as string}:DELIVERED`,
    ]);
  });

  it.each([
    ["rien", undefined],
    ["null", null],
    ["un texte", "bonjour"],
    ["un tableau", []],
    ["un autre objet que WhatsApp", { object: "page", entry: [] }],
    ["une entrée sans changements", { object: "whatsapp_business_account", entry: [{ id: "1" }] }],
    [
      "un autre champ que « messages »",
      {
        object: "whatsapp_business_account",
        entry: [{ changes: [{ field: "message_template_status_update", value: {} }] }],
      },
    ],
  ])("charge inattendue (%s) : aucune erreur, aucun événement", (_label, payload) => {
    expect(parseWhatsAppWebhook(payload)).toEqual([]);
  });
});
