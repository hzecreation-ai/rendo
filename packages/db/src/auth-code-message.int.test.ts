import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, inject, it } from "vitest";
import {
  deleteExpiredAuthCodeMessages,
  findAuthCodeMessageState,
  findLatestAuthCodeMessageState,
  recordAuthCodeMessage,
} from "./auth-code-message";
import { createDbClient } from "./client";
import { type WhatsAppEventRecord, recordWhatsAppEventForWebhook } from "./whatsapp-webhook";

// Ticket 027-f : état d'envoi des codes de connexion WhatsApp (table `AuthCodeMessage`), webhook et purge, dans une
// vraie base (jetable, migrée).
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

const HOUR_MS = 60 * 60 * 1000;
const SENT_AT = new Date("2027-03-01T10:00:00Z");
const later = (ms: number) => new Date(SENT_AT.getTime() + ms);

/** Envoi fictif : identifiant de Meta et empreinte de numéro uniques (les tests partagent la base). */
async function sentCode(phoneKey = `empreinte-${randomUUID()}`, sentAt = SENT_AT) {
  const waMessageId = `wamid.AUTH-${randomUUID()}`;
  const id = await recordAuthCodeMessage(db, { waMessageId, phoneKey, sentAt });
  return { id, waMessageId, phoneKey };
}

function status(
  messageId: string,
  value: "SENT" | "DELIVERED" | "READ" | "FAILED",
  errorCodes: number[] = [],
  eventId = `${messageId}:${value}`,
): WhatsAppEventRecord {
  return { kind: "STATUS", eventId, messageId, status: value, errorCodes };
}

describe("AuthCodeMessage (CA1)", () => {
  it("une ligne par code accepté : identifiant opaque, statut SENT, gardée 24 heures, sans numéro", async () => {
    const { id, waMessageId, phoneKey } = await sentCode();
    const row = await db.authCodeMessage.findUniqueOrThrow({ where: { id } });
    expect(row).toEqual({
      id,
      waMessageId,
      phoneKey,
      status: "SENT",
      errorCode: null,
      createdAt: SENT_AT,
      expiresAt: later(24 * HOUR_MS),
    });
    // Aucune colonne ne peut porter le numéro : la table n'a que ces champs.
    expect(Object.keys(row).sort()).toEqual(
      ["createdAt", "errorCode", "expiresAt", "id", "phoneKey", "status", "waMessageId"].sort(),
    );
  });

  it("état par identifiant : rien pour un identifiant inconnu, mal formé ou expiré", async () => {
    const { id } = await sentCode();
    expect(await findAuthCodeMessageState(db, id, later(1000))).toEqual({
      status: "SENT",
      errorCode: null,
      createdAt: SENT_AT,
    });
    expect(await findAuthCodeMessageState(db, randomUUID(), later(1000))).toBeNull();
    expect(await findAuthCodeMessageState(db, "pas-un-uuid", later(1000))).toBeNull();
    expect(await findAuthCodeMessageState(db, "' OR 1=1 --", later(1000))).toBeNull();
    expect(await findAuthCodeMessageState(db, id, later(24 * HOUR_MS))).toBeNull();
  });

  it("dernier envoi d'un numéro : le plus récent, et seulement pendant 24 heures", async () => {
    const phoneKey = `empreinte-${randomUUID()}`;
    await sentCode(phoneKey, SENT_AT);
    const second = await sentCode(phoneKey, later(HOUR_MS));
    await db.authCodeMessage.update({
      where: { id: second.id },
      data: { status: "FAILED", errorCode: "131026" },
    });
    expect(await findLatestAuthCodeMessageState(db, phoneKey, later(2 * HOUR_MS))).toMatchObject({
      status: "FAILED",
      errorCode: "131026",
    });
    expect(await findLatestAuthCodeMessageState(db, phoneKey, later(25 * HOUR_MS))).toBeNull();
    expect(await findLatestAuthCodeMessageState(db, `autre-${randomUUID()}`, later(HOUR_MS))).toBeNull();
  });
});

describe("webhook : statut d'un code de connexion (CA2)", () => {
  it("échec 131026 après coup : FAILED avec le code de Meta ; renvoyé par Meta : sans effet", async () => {
    const { id, waMessageId } = await sentCode();
    const failed = status(waMessageId, "FAILED", [131026]);
    expect(await recordWhatsAppEventForWebhook(db, failed, SENT_AT)).toEqual({
      kind: "AUTH_CODE_STATUS_UPDATED",
      status: "FAILED",
    });
    expect(await findAuthCodeMessageState(db, id, later(1000))).toMatchObject({
      status: "FAILED",
      errorCode: "131026",
    });
    expect(await recordWhatsAppEventForWebhook(db, failed, SENT_AT)).toEqual({ kind: "DUPLICATE" });
  });

  it("remis puis lu ; un statut en retard ne fait pas reculer ; un échec après remise est ignoré", async () => {
    const { id, waMessageId } = await sentCode();
    expect(await recordWhatsAppEventForWebhook(db, status(waMessageId, "DELIVERED"), SENT_AT)).toEqual({
      kind: "AUTH_CODE_STATUS_UPDATED",
      status: "DELIVERED",
    });
    expect(await recordWhatsAppEventForWebhook(db, status(waMessageId, "READ"), SENT_AT)).toEqual({
      kind: "AUTH_CODE_STATUS_UPDATED",
      status: "READ",
    });
    expect(await recordWhatsAppEventForWebhook(db, status(waMessageId, "SENT"), SENT_AT)).toEqual({
      kind: "AUTH_CODE_STATUS_UNCHANGED",
      status: "READ",
    });
    expect(await recordWhatsAppEventForWebhook(db, status(waMessageId, "FAILED", [131026]), SENT_AT)).toEqual(
      {
        kind: "AUTH_CODE_STATUS_UNCHANGED",
        status: "READ",
      },
    );
    expect(await findAuthCodeMessageState(db, id, later(1000))).toMatchObject({
      status: "READ",
      errorCode: null,
    });
  });

  it("autre échec : le premier code de Meta est gardé", async () => {
    const { id, waMessageId } = await sentCode();
    await recordWhatsAppEventForWebhook(db, status(waMessageId, "FAILED", [131049, 131026]), SENT_AT);
    expect(await findAuthCodeMessageState(db, id, later(1000))).toMatchObject({
      status: "FAILED",
      errorCode: "131049",
    });
  });

  it("ni rappel ni code : UNKNOWN_MESSAGE, comme avant", async () => {
    expect(
      await recordWhatsAppEventForWebhook(
        db,
        status(`wamid.INCONNU-${randomUUID()}`, "FAILED", [131026]),
        SENT_AT,
      ),
    ).toEqual({ kind: "UNKNOWN_MESSAGE" });
  });
});

describe("purge quotidienne (CA5)", () => {
  it("efface les lignes dont l'échéance est passée ou atteinte, garde les autres", async () => {
    // Dates du passé lointain : les lignes des autres tests (2027) ne sont jamais touchées.
    const now = new Date("2020-01-02T03:00:00Z");
    const expired = await sentCode(undefined, new Date("2020-01-01T02:00:00Z"));
    const exactlyDue = await sentCode(undefined, new Date("2020-01-01T03:00:00Z"));
    const kept = await sentCode(undefined, new Date("2020-01-01T03:30:00Z"));

    expect(await deleteExpiredAuthCodeMessages(db, now)).toBeGreaterThanOrEqual(2);

    const ids = [expired.id, exactlyDue.id, kept.id];
    const left = await db.authCodeMessage.findMany({ where: { id: { in: ids } }, select: { id: true } });
    expect(left).toEqual([{ id: kept.id }]);
    await db.authCodeMessage.delete({ where: { id: kept.id } });
  });
});
