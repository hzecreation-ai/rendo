import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { type DbClient, type Professional, createDbClient, hashWhatsAppMessageId } from "@rdv/db";
import {
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  testAppointmentData,
  unreachableDatabaseUrl,
} from "@rdv/db/testing";
import { signWhatsAppWebhookBody } from "@rdv/integrations";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  type ClientReplyNotice,
  type WhatsAppWebhookDependencies,
  handleWhatsAppWebhook,
} from "./whatsapp-webhook-handler";

// Ticket 021-d : webhook WhatsApp de bout en bout côté serveur (base réelle, faux webhooks signés). Les charges
// reprennent la forme des exemples officiels de Meta (pages « button » et « status », copiées au ticket 021-a dans
// `packages/integrations/src/whatsapp/fixtures/`), avec nos identifiants de messages.
let databaseUrl: string;
let db: DbClient;
let pro: Professional;
let clientId: string;

beforeAll(async () => {
  databaseUrl = await createMigratedTestDatabase();
  db = createDbClient(databaseUrl);
  pro = await createTestProfessional(db);
  const client = await db.client.create({
    data: { professionalId: pro.id, displayName: "Client", phoneE164: "+212600000981" },
  });
  clientId = client.id;
}, 60_000);

afterAll(async () => {
  await db?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

// Clé fictive, sans valeur secrète.
const APP_SECRET = "cle-secrete-de-test";
/** Clé fictive des empreintes des identifiants de Meta (BUG-031). */
const HASH_KEY = "cle-de-test-des-empreintes";
const NOW = new Date("2027-03-01T10:00:00Z");
/** Numéro fictif du client, tel que Meta l'écrit (sans « + ») : il ne doit jamais apparaître au journal. */
const CLIENT_DIGITS = "212600000981";
let nextDay = 0;

async function createAppointment() {
  nextDay += 1;
  const startsAt = new Date(Date.UTC(2027, 3, nextDay, 9));
  const appointment = await db.appointment.create({ data: testAppointmentData(pro.id, clientId, startsAt) });
  const waMessageId = `wamid.TEST-${randomUUID()}`;
  const reminder = await db.reminder.create({
    data: {
      appointmentId: appointment.id,
      kind: "DAY_BEFORE",
      status: "SENT",
      waMessageId,
      locale: "fr",
      templateName: "rappel_visio",
      dueAt: NOW,
    },
  });
  return { appointment, waMessageId, reminderId: reminder.id };
}

/** Enveloppe d'un webhook « messages » (exemples officiels de Meta). */
function envelope(value: Record<string, unknown>): string {
  return JSON.stringify({
    object: "whatsapp_business_account",
    entry: [
      {
        id: "102290129340398",
        changes: [
          {
            value: {
              messaging_product: "whatsapp",
              metadata: { display_phone_number: "15550783881", phone_number_id: "106540352242922" },
              ...value,
            },
            field: "messages",
          },
        ],
      },
    ],
  });
}

function buttonMessage(contextId: string, label: string, id = `wamid.IN-${randomUUID()}`) {
  return {
    context: { from: "15550783881", id: contextId },
    from: CLIENT_DIGITS,
    id,
    timestamp: "1750091045",
    type: "button",
    button: { payload: label, text: label },
  };
}

function statusItem(id: string, status: string, errors?: unknown[]) {
  return { id, status, timestamp: "1751142888", recipient_id: CLIENT_DIGITS, ...(errors ? { errors } : {}) };
}

let logs: unknown[][] = [];
let notices: ClientReplyNotice[] = [];

function deps(overrides: Partial<WhatsAppWebhookDependencies> = {}): WhatsAppWebhookDependencies {
  return {
    db,
    appSecret: APP_SECRET,
    hashKey: HASH_KEY,
    now: () => NOW,
    log: (...args) => void logs.push(args),
    onClientReply: (notice) => void notices.push(notice),
    ...overrides,
  };
}

async function deliver(
  body: string,
  overrides: Partial<WhatsAppWebhookDependencies> = {},
  signature?: string | null,
) {
  const header = signature === undefined ? signWhatsAppWebhookBody(body, APP_SECRET) : signature;
  return handleWhatsAppWebhook(body, header, deps(overrides));
}

async function statusOf(appointmentId: string) {
  return (await db.appointment.findUniqueOrThrow({ where: { id: appointmentId }, select: { status: true } }))
    .status;
}

function resetObservers() {
  logs = [];
  notices = [];
}

describe("webhook WhatsApp (ticket 021-d)", () => {
  it("« Je confirme » (libellé français) : confirmé, point d'accroche appelé une fois", async () => {
    resetObservers();
    const { appointment, waMessageId } = await createAppointment();
    const body = envelope({ messages: [buttonMessage(waMessageId, "Je confirme")] });
    expect(await deliver(body)).toMatchObject({ status: 200, outcomes: [{ kind: "REPLY_APPLIED" }] });
    expect(await statusOf(appointment.id)).toBe("CONFIRMED");
    expect(notices).toEqual([
      { appointmentId: appointment.id, professionalId: pro.id, reply: "CONFIRM", status: "CONFIRMED" },
    ]);
    // Renvoyé par Meta : rien de plus, pas de seconde notification (CA2).
    expect(await deliver(body)).toEqual({ status: 200, outcomes: [{ kind: "DUPLICATE" }] });
    expect(notices).toHaveLength(1);
  });

  it("« J'annule » en arabe : annulé par le client", async () => {
    resetObservers();
    const { appointment, waMessageId } = await createAppointment();
    const body = envelope({ messages: [buttonMessage(waMessageId, "أُلغي الموعد")] });
    expect(await deliver(body)).toMatchObject({ status: 200 });
    const row = await db.appointment.findUniqueOrThrow({
      where: { id: appointment.id },
      select: { status: true, cancelledBy: true },
    });
    expect(row).toEqual({ status: "CANCELLED", cancelledBy: "CLIENT" });
    expect(notices).toMatchObject([{ reply: "CANCEL", status: "CANCELLED" }]);
  });

  it("signature fausse, absente, ou clé non configurée : 401, rien n'est traité", async () => {
    resetObservers();
    const { appointment, waMessageId } = await createAppointment();
    const message = buttonMessage(waMessageId, "J'annule");
    const body = envelope({ messages: [message] });
    expect(await deliver(body, {}, signWhatsAppWebhookBody(body, "autre-cle"))).toEqual({ status: 401 });
    expect(await deliver(body, {}, null)).toEqual({ status: 401 });
    expect(await deliver(body, { appSecret: "" }, signWhatsAppWebhookBody(body, ""))).toEqual({
      status: 401,
    });
    // Corps modifié après signature.
    expect(await deliver(`${body} `, {}, signWhatsAppWebhookBody(body, APP_SECRET))).toEqual({ status: 401 });
    expect(await statusOf(appointment.id)).toBe("BOOKED");
    expect(
      await db.processedWebhook.count({ where: { externalId: hashWhatsAppMessageId(HASH_KEY, message.id) } }),
    ).toBe(0);
    expect(logs.map(([, , details]) => details)).toEqual([
      { reason: "BAD_SIGNATURE" },
      { reason: "BAD_SIGNATURE" },
      { reason: "MISSING_APP_SECRET" },
      { reason: "BAD_SIGNATURE" },
    ]);
  });

  it("corps signé mais illisible : 400 ; charge inattendue : 200 sans rien faire", async () => {
    expect(await deliver("{pas du json")).toEqual({ status: 400 });
    expect(await deliver(JSON.stringify({ object: "page", entry: [] }))).toEqual({
      status: 200,
      outcomes: [],
    });
    expect(await deliver(envelope({ messages: [{ id: "x" }], statuses: [{ status: "sent" }] }))).toEqual({
      status: 200,
      outcomes: [],
    });
  });

  it("réponse ignorée : notée avec sa raison et le bouton, sans numéro ni identifiant WhatsApp (CA4)", async () => {
    resetObservers();
    const past = await db.appointment.create({
      data: testAppointmentData(pro.id, clientId, new Date(NOW.getTime() - 30 * 60_000)),
    });
    const waMessageId = `wamid.TEST-${randomUUID()}`;
    const reminder = await db.reminder.create({
      data: {
        appointmentId: past.id,
        kind: "HOUR_BEFORE",
        status: "READ",
        waMessageId,
        locale: "fr",
        templateName: "rappel_visio",
        dueAt: NOW,
      },
    });
    const unknownContext = `wamid.INCONNU-${randomUUID()}`;
    const body = envelope({
      contacts: [{ profile: { name: "Nom du client" }, wa_id: CLIENT_DIGITS }],
      messages: [buttonMessage(waMessageId, "J'annule"), buttonMessage(unknownContext, "Je confirme")],
    });
    expect(await deliver(body)).toMatchObject({ status: 200 });
    expect(await statusOf(past.id)).toBe("BOOKED");
    expect(logs).toEqual([
      [
        "warn",
        "Réponse au rappel ignorée",
        { reason: "APPOINTMENT_PAST", button: "CANCEL", reminderId: reminder.id },
      ],
      ["warn", "Réponse à un message inconnu ignorée", { reason: "UNKNOWN_REMINDER", button: "CONFIRM" }],
    ]);
    const written = JSON.stringify(logs);
    for (const secret of [CLIENT_DIGITS, waMessageId, unknownContext, "Nom du client"]) {
      expect(written).not.toContain(secret);
    }
    expect(notices).toEqual([]);
  });

  it("message libre : trace seule, sans texte ni numéro (CA6)", async () => {
    const id = `wamid.LIBRE-${randomUUID()}`;
    const body = envelope({
      messages: [
        {
          from: CLIENT_DIGITS,
          id,
          timestamp: "1750091045",
          type: "text",
          text: { body: "Salam, je serai en retard" },
        },
      ],
    });
    expect(await deliver(body)).toEqual({ status: 200, outcomes: [{ kind: "INBOUND_TEXT_RECORDED" }] });
    const rows = await db.processedWebhook.findMany({
      where: { externalId: hashWhatsAppMessageId(HASH_KEY, id) },
    });
    expect(rows).toHaveLength(1);
    expect(JSON.stringify(rows)).not.toContain("retard");
    expect(JSON.stringify(rows)).not.toContain(CLIENT_DIGITS);
  });

  // BUG-031, CA1 : l'identifiant d'un message de Meta contient un numéro en base64 (« wamid.HBgLMTY1… » donne
  // « 16503879439 »). Exemples officiels de Meta, livrés tels quels.
  it.each(["status-sent", "button-reply", "text-message"])(
    "BUG-031 : exemple de Meta « %s » noté sans l'identifiant d'origine ni sa partie en base64",
    async (name) => {
      const body = await readFile(
        new URL(`../../../../../packages/integrations/src/whatsapp/fixtures/${name}.json`, import.meta.url),
        "utf8",
      );
      const { value } = JSON.parse(body).entry[0].changes[0];
      const messageId: string = (value.statuses ?? value.messages)[0].id;
      const base64Part = messageId.replace(/^wamid\./, "");
      expect(Buffer.from(base64Part, "base64").toString("latin1")).toContain("16503879439");

      const before = new Set((await db.processedWebhook.findMany()).map((row) => row.id));
      const first = await deliver(body);
      expect(first.status).toBe(200);
      expect("outcomes" in first ? first.outcomes : []).toHaveLength(1);

      const added = (await db.processedWebhook.findMany()).filter((row) => !before.has(row.id));
      expect(added).toHaveLength(1);
      const written = JSON.stringify(added);
      expect(written).not.toContain(messageId);
      expect(written).not.toContain(base64Part);
      // Meta renvoie le même événement : toujours reconnu (CA3).
      expect(await deliver(body)).toEqual({ status: 200, outcomes: [{ kind: "DUPLICATE" }] });
    },
  );

  it("statuts dans le désordre dans une même requête : READ reste READ ; failed → FAILED avec le code (CA5)", async () => {
    resetObservers();
    const first = await createAppointment();
    const second = await createAppointment();
    const body = envelope({
      statuses: [
        statusItem(first.waMessageId, "read"),
        statusItem(first.waMessageId, "delivered"),
        statusItem(second.waMessageId, "failed", [{ code: 131026, title: "Message undeliverable." }]),
        statusItem(`wamid.AUTRE-${randomUUID()}`, "delivered"),
      ],
    });
    expect(await deliver(body)).toMatchObject({ status: 200 });
    const reminders = await db.reminder.findMany({
      where: { id: { in: [first.reminderId, second.reminderId] } },
      select: { id: true, status: true, errorCode: true },
    });
    expect(reminders.find((row) => row.id === first.reminderId)).toMatchObject({
      status: "READ",
      errorCode: null,
    });
    expect(reminders.find((row) => row.id === second.reminderId)).toMatchObject({
      status: "FAILED",
      errorCode: "131026",
    });
    // Seul l'échec est noté ; le statut d'un autre message (code de connexion…) ne l'est pas.
    expect(logs).toEqual([
      ["warn", "Rappel non remis (statut de Meta)", { reminderId: second.reminderId, errorCodes: [131026] }],
    ]);
  });

  it("100 événements dans une même requête : tous traités, rapidement (CA8)", async () => {
    resetObservers();
    const appointments = await Promise.all(Array.from({ length: 50 }, () => createAppointment()));
    const messages = appointments.map(({ waMessageId }) => buttonMessage(waMessageId, "Je confirme"));
    const statuses = appointments.map(({ waMessageId }) => statusItem(waMessageId, "delivered"));
    const started = Date.now();
    const result = await deliver(envelope({ messages, statuses }));
    const elapsedMs = Date.now() - started;
    expect(result.status).toBe(200);
    expect("outcomes" in result ? result.outcomes : []).toHaveLength(100);
    expect(notices).toHaveLength(50);
    const confirmed = await db.appointment.count({
      where: { id: { in: appointments.map(({ appointment }) => appointment.id) }, status: "CONFIRMED" },
    });
    expect(confirmed).toBe(50);
    // Borne large (base partagée) : Meta attend une réponse en quelques secondes.
    expect(elapsedMs).toBeLessThan(10_000);
  });

  it("point d'accroche en erreur : noté, la réponse reste appliquée", async () => {
    resetObservers();
    const { appointment, waMessageId } = await createAppointment();
    const body = envelope({ messages: [buttonMessage(waMessageId, "Je confirme")] });
    const result = await deliver(body, {
      onClientReply: () => {
        throw new TypeError("panne");
      },
    });
    expect(result.status).toBe(200);
    expect(await statusOf(appointment.id)).toBe("CONFIRMED");
    expect(logs).toEqual([["error", "Webhook WhatsApp : échec du point d'accroche", { name: "TypeError" }]]);
  });

  it("base injoignable : 500 (Meta renverra), sans détail de l'erreur", async () => {
    resetObservers();
    const unreachable = createDbClient(unreachableDatabaseUrl);
    try {
      const body = envelope({ statuses: [statusItem(`wamid.X-${randomUUID()}`, "sent")] });
      expect(await deliver(body, { db: unreachable })).toEqual({ status: 500 });
      expect(logs).toHaveLength(1);
      expect(logs[0]?.[1]).toBe("Webhook WhatsApp : enregistrement impossible");
    } finally {
      await unreachable.$disconnect();
    }
  });
});
