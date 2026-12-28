import { randomUUID } from "node:crypto";
import { type DbClient, createDbClient, forAdmin, forProfessional } from "@rdv/db";
import {
  SUBSCRIPTION_NOT_OPEN,
  SUBSCRIPTION_OPEN,
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  forAdminUpToDate,
} from "@rdv/db/testing";
import { type EmailMessage, type EmailSender, EmailSendError } from "@rdv/integrations";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { ActionOutcome, AdminActionDependencies } from "./action-flow";
import { planText } from "./action-labels";
import type { PaymentState, ReasonState } from "./action-state";
import { formatAdminDate } from "./admin-format";
import { ADMIN_TEXTS } from "./admin-texts";
import { previewPaymentEffect, submitPayment, toInitialPaymentState } from "./payment-flow";
import { sendPaymentReceivedEmail } from "./subscription-email-sender";
import { submitVoidEntry, toVoidPreview } from "./void-entry-flow";

// Ticket 059-m : « Noter un paiement », « Annuler cette ligne » et l'e-mail « paiement reçu », sur une vraie base.
// Professionnel type : profil du 5 janvier 2027, essai jusqu'au 4 février, grâce jusqu'au 11, suspendu le 12.

let databaseUrl: string;
let db: DbClient;

beforeAll(async () => {
  databaseUrl = await createMigratedTestDatabase();
  db = createDbClient(databaseUrl);
}, 60_000);

afterAll(async () => {
  await db?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

const on = (date: string, opening: AdminActionDependencies["opening"] = SUBSCRIPTION_OPEN) => ({
  admin: forAdmin(db),
  actorUserId: "00000000-0000-4000-8000-000000000001",
  opening,
  now: new Date(date.includes("T") ? date : `${date}T12:00:00Z`),
});
const plain = (text: string | null | undefined) => text?.replace(/[\u00A0\u202F]/g, " ") ?? null;

async function createPro({ isEmailProven = true, locale = "fr" as "fr" | "ar" } = {}): Promise<string> {
  const { id } = await createTestProfessional(db, { displayName: "Studio Exemple" });
  await db.professional.update({
    where: { id },
    data: {
      createdAt: new Date("2027-01-05T09:00:00Z"),
      locale,
      user: { update: { emailVerified: isEmailProven } },
    },
  });
  return id;
}

const typed = (overrides: Partial<PaymentState["values"]> = {}): PaymentState["values"] => ({
  plan: "WITH_VIDEO",
  months: "1",
  amount: "12,34",
  method: "CASH",
  receivedOn: "2027-01-20",
  note: "",
  ...overrides,
});

const count = async (professionalId: string) => ({
  entries: await db.subscriptionEntry.count({ where: { professionalId } }),
  voided: await db.subscriptionEntry.count({ where: { professionalId, voidedAt: { not: null } } }),
  actions: await db.adminAction.count({ where: { professionalId } }),
});

/** L'écran, tel qu'il s'ouvre et se remplit : l'aperçu, puis l'envoi. */
async function fillPayment(
  id: string,
  date: string,
  overrides: Partial<PaymentState["values"]> = {},
  opening?: AdminActionDependencies["opening"],
) {
  const values = typed(overrides);
  const preview = await previewPaymentEffect(on(date, opening), id, values);
  return { preview, sent: { values, shownEffect: preview?.shownEffect ?? "", submissionKey: randomUUID() } };
}

async function pay(id: string, date: string, overrides: Partial<PaymentState["values"]> = {}) {
  const { sent } = await fillPayment(id, date, { receivedOn: date, ...overrides });
  const outcome = await submitPayment(on(date), id, sent);
  if (outcome.kind !== "SAVED") throw new Error(`Paiement non enregistré : ${JSON.stringify(outcome)}`);
  return outcome.targetId;
}

function formOf<State>(outcome: ActionOutcome<State>): State {
  if (outcome.kind !== "FORM") throw new Error(`Formulaire attendu, reçu : ${outcome.kind}`);
  return outcome.state;
}

async function voidPreview(id: string, entryId: string, date: string) {
  const record = await forAdmin(db).findProfessional(id, on(date));
  return toVoidPreview(record!, entryId, on(date).now);
}

const voidSent = (shownEffect: string, reason = "Erreur de durée") => ({
  values: { reason } satisfies ReasonState["values"],
  shownEffect,
  submissionKey: randomUUID(),
});

describe("noter un paiement", () => {
  it("à l'arrivée : ni formule, ni durée, ni moyen, ni montant ; reçu aujourd'hui (CA1, CA17)", async () => {
    const id = await createPro();
    // 23 h 30 à Casablanca comme en temps universel : le jour est celui du Maroc.
    const { now, admin, opening } = on("2027-01-20T23:30:00Z");
    const record = await admin.findProfessional(id, { now, opening });
    expect(toInitialPaymentState(record!, now)).toMatchObject({
      status: "IDLE",
      values: { plan: "", months: "", amount: "", method: "", receivedOn: "2027-01-20", note: "" },
      preview: null,
      isManuallySuspended: false,
    });
  });

  it.each([
    [
      "essai, avec visio",
      "2027-01-20",
      {},
      "Échéance : 4 février 2027 → 4 mars 2027. État : Actif.",
      "Formule : Avec visio",
      [],
    ],
    [
      "essai, sans visio : la visio reste jusqu'à la fin de l'essai",
      "2027-01-20",
      { plan: "WITHOUT_VIDEO" },
      "Échéance : 4 février 2027 → 4 mars 2027. État : Actif.",
      "Formule : Avec visio jusqu'au 4 février 2027, puis Sans visio",
      [],
    ],
    [
      "grâce, sans visio : la visio ferme aussitôt",
      "2027-02-08",
      { plan: "WITHOUT_VIDEO", receivedOn: "2027-02-08" },
      "Échéance : 4 février 2027 → 4 mars 2027. État : Actif.",
      "Formule : Sans visio",
      [ADMIN_TEXTS.payment.videoCloses],
    ],
    [
      "suspendu pour impayé, un an",
      "2027-02-20",
      { months: "12", receivedOn: "2027-02-20" },
      "Échéance : 4 février 2027 → 20 février 2028. État : Actif.",
      "Formule : Avec visio",
      [],
    ],
    [
      "reçu à temps, noté deux mois plus tard : encore impayé (CA3)",
      "2027-04-01",
      { receivedOn: "2027-02-05" },
      "Échéance : 4 février 2027 → 4 mars 2027. État : Suspendu (impayé).",
      null,
      [],
    ],
  ])("aperçu : %s", async (_, date, overrides, sentence, plan, warnings) => {
    const id = await createPro();
    const { preview, sent } = await fillPayment(id, date, overrides);
    expect(plain(preview!.sentence)).toBe(sentence);
    if (plan !== null) expect(plain(preview!.planText)).toBe(plan);
    expect(preview!.warnings).toEqual(warnings);

    // Ce qui est enregistré est ce qui a été montré.
    expect(await submitPayment(on(date), id, sent)).toMatchObject({ kind: "SAVED" });
    const record = (await forAdmin(db).findProfessional(id, on(date)))!;
    const { dueAfter, statusAfter } = record.entries[0]!.recordedEffect!;
    expect(sentence).toContain(`État : ${ADMIN_TEXTS.status[statusAfter!]}`);
    expect(dueAfter).toBe(record.status.dueOn);
  });

  it("aucun aperçu tant qu'un choix manque ou que la date n'est pas valable", async () => {
    const id = await createPro();
    const previewWith = async (overrides: Partial<PaymentState["values"]>) =>
      (await fillPayment(id, "2027-01-20", overrides)).preview;
    for (const overrides of [
      { plan: "" },
      { months: "" },
      { months: "3" },
      { receivedOn: "" },
      { receivedOn: "2027-01-21" },
      { receivedOn: "2027-01-04" },
      { receivedOn: "2027-02-31" },
    ]) {
      expect(await previewWith(overrides), JSON.stringify(overrides)).toBeNull();
    }
    expect(await previewPaymentEffect(on("2027-01-20"), randomUUID(), typed())).toBeNull();
    expect(await previewPaymentEffect(on("2027-01-20", SUBSCRIPTION_NOT_OPEN), id, typed())).toBeNull();
  });

  it("tout oublié : une erreur par champ, saisie rendue, rien d'enregistré (CA4, CA17)", async () => {
    const id = await createPro();
    const values = { plan: "", months: "", amount: "", method: "", receivedOn: "", note: "é".repeat(501) };
    const outcome = await submitPayment(on("2027-01-20"), id, {
      values,
      shownEffect: "",
      submissionKey: randomUUID(),
    });
    const { error } = ADMIN_TEXTS.payment;
    expect(formOf(outcome)).toMatchObject({
      status: "INVALID",
      values,
      errors: {
        plan: error.plan,
        months: error.duration,
        amount: error.amount,
        method: error.method,
        receivedOn: error.date,
        note: ADMIN_TEXTS.error.textTooLong(500),
      },
    });
    expect(await count(id)).toEqual({ entries: 0, voided: 0, actions: 0 });
  });

  it.each([
    [{ amount: "0" }, "amount", ADMIN_TEXTS.payment.error.amount],
    [{ amount: "" }, "amount", ADMIN_TEXTS.payment.error.amount],
    [{ amount: "douze" }, "amount", ADMIN_TEXTS.payment.error.amountFormat],
    [{ amount: "-5" }, "amount", ADMIN_TEXTS.payment.error.amountFormat],
    [{ amount: "12,345" }, "amount", ADMIN_TEXTS.payment.error.amountFormat],
    [{ amount: "100000,01" }, "amount", ADMIN_TEXTS.payment.error.amountTooHigh],
    [{ receivedOn: "2027-01-21" }, "receivedOn", ADMIN_TEXTS.payment.error.future],
    [{ receivedOn: "2027-01-04" }, "receivedOn", ADMIN_TEXTS.payment.error.tooEarly],
  ])("refusé à côté du champ : %o (CA4, CA15)", async (overrides, field, text) => {
    const id = await createPro();
    const { sent } = await fillPayment(id, "2027-01-20", overrides);
    const state = formOf(await submitPayment(on("2027-01-20"), id, sent));
    expect(state).toMatchObject({ status: "INVALID", values: sent.values });
    expect(state.errors).toEqual({ [field]: text });
    expect(await count(id)).toMatchObject({ entries: 0 });
  });

  it("enregistre le montant, le moyen, la date et la note nettoyée", async () => {
    const id = await createPro();
    const targetId = await pay(id, "2027-01-20", {
      amount: "1 234,5",
      method: "BANK_TRANSFER",
      note: "  Reçu\u00a0 n° 12 ",
    });
    expect(await db.subscriptionEntry.findUniqueOrThrow({ where: { id: targetId } })).toMatchObject({
      amountCentimes: 123_450,
      method: "BANK_TRANSFER",
      receivedOn: new Date("2027-01-20T00:00:00Z"),
      note: "Reçu n° 12",
    });
  });

  it("envoyé avant l'arrivée de l'aperçu : il est montré, rien n'est enregistré", async () => {
    const id = await createPro();
    const { sent } = await fillPayment(id, "2027-01-20");
    const first = formOf(await submitPayment(on("2027-01-20"), id, { ...sent, shownEffect: "" }));
    expect(first).toMatchObject({ status: "PREVIEWED", values: sent.values });
    expect(first.preview!.shownEffect).toBe(sent.shownEffect);
    expect(await count(id)).toMatchObject({ entries: 0 });
  });

  it("deux envois simultanés du même formulaire : un paiement, un e-mail (CA5)", async () => {
    const id = await createPro();
    const { sent } = await fillPayment(id, "2027-01-20");
    const outbox = emailOutbox();
    const outcomes = await Promise.all(
      [1, 2].map(async () => {
        const outcome = await submitPayment(on("2027-01-20"), id, sent);
        if (outcome.kind === "SAVED") {
          await sendPaymentReceivedEmail(emailDependencies(outbox), id, outcome.targetId);
        }
        return outcome;
      }),
    );
    expect(outcomes[0]).toMatchObject({ kind: "SAVED" });
    expect(outcomes[1]).toEqual(outcomes[0]);
    expect(await count(id)).toEqual({ entries: 1, voided: 0, actions: 1 });
    expect(outbox.messages).toHaveLength(1);
  });

  it("situation changée entre l'aperçu et l'envoi : nouvel effet montré, saisie gardée (CA9)", async () => {
    const id = await createPro();
    const { sent } = await fillPayment(id, "2027-01-20", { note: "Chèque remis" });
    await pay(id, "2027-01-20");
    const state = formOf(await submitPayment(on("2027-01-20"), id, sent));
    expect(state).toMatchObject({
      status: "CHANGED",
      values: sent.values,
      submissionKey: sent.submissionKey,
      isManuallySuspended: false,
    });
    expect(plain(state.preview!.sentence)).toBe("Échéance : 4 mars 2027 → 4 avril 2027. État : Actif.");
    expect(await count(id)).toMatchObject({ entries: 1 });

    // Renvoyé avec le nouvel effet : enregistré.
    const again = { ...sent, shownEffect: state.preview!.shownEffect };
    expect(await submitPayment(on("2027-01-20"), id, again)).toMatchObject({ kind: "SAVED" });
    expect(await count(id)).toMatchObject({ entries: 2 });
  });

  it("suspendu à la main entre-temps : refusé, l'écran prévient que rien ne rouvrira (CA3, CA9)", async () => {
    const id = await createPro();
    const { sent } = await fillPayment(id, "2027-01-20");
    await forAdminUpToDate(db).suspend(on("2027-01-20"), id, { reason: "Litige" });
    const state = formOf(await submitPayment(on("2027-01-20"), id, sent));
    expect(state).toMatchObject({ status: "CHANGED", isManuallySuspended: true });
    expect(plain(state.preview!.sentence)).toContain("État : Suspendu à la main.");
    const again = { ...sent, shownEffect: state.preview!.shownEffect };
    expect(await submitPayment(on("2027-01-20"), id, again)).toMatchObject({ kind: "SAVED" });
  });

  it("réponse perdue, puis saisie corrigée : le premier paiement se voit, la clé change", async () => {
    const id = await createPro();
    const { sent } = await fillPayment(id, "2027-01-20");
    await submitPayment(on("2027-01-20"), id, sent);
    const corrected = { ...sent, values: typed({ amount: "99" }) };
    const state = formOf(await submitPayment(on("2027-01-20"), id, corrected));
    expect(state).toMatchObject({ status: "CHANGED", values: corrected.values });
    expect(state.submissionKey).not.toBe(sent.submissionKey);
    expect(plain(state.preview!.sentence)).toContain("4 mars 2027 → 4 avril 2027");
    expect(await count(id)).toMatchObject({ entries: 1 });
  });

  it("compte en suppression, abonnement fermé ou compte inconnu : refusé par le serveur (CA11)", async () => {
    const id = await createPro();
    const { sent } = await fillPayment(id, "2027-01-20");
    expect(await submitPayment(on("2027-01-20", SUBSCRIPTION_NOT_OPEN), id, sent)).toEqual({
      kind: "SITUATION_CHANGED",
    });
    await forProfessional(db, id).requestAccountDeletion(on("2027-01-20").now);
    expect(await submitPayment(on("2027-01-20"), id, sent)).toEqual({ kind: "SITUATION_CHANGED" });
    expect(await submitPayment(on("2027-01-20"), randomUUID(), sent)).toEqual({ kind: "NOT_FOUND" });
    expect(await submitPayment(on("2027-01-20"), "pas-un-identifiant", sent)).toEqual({ kind: "NOT_FOUND" });
    expect(await count(id)).toMatchObject({ entries: 0 });
  });

  it("panne : saisie et clé gardées, erreur notée sans la saisie", async () => {
    const id = await createPro();
    const { sent } = await fillPayment(id, "2027-01-20", { note: "Note privée" });
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const dependencies = on("2027-01-20");
    const failing = {
      ...dependencies,
      admin: { ...dependencies.admin, recordPayment: () => Promise.reject(new Error("panne")) },
    };
    const state = formOf(await submitPayment(failing, id, sent));
    expect(state).toMatchObject({
      status: "FAILED",
      values: sent.values,
      submissionKey: sent.submissionKey,
      preview: { shownEffect: sent.shownEffect },
    });
    expect(JSON.stringify(log.mock.calls)).not.toContain("Note privée");
    log.mockRestore();
  });
});

describe("échéances d'un bout à l'autre, calculées à la main (besoins 10.3)", () => {
  /** Fiche après l'action : échéance et état. */
  const situation = async (id: string, date: string) => {
    const { status } = (await forAdmin(db).findProfessional(id, on(date)))!;
    return [new Date(status.dueOn!).toISOString().slice(0, 10), status.state];
  };
  const createdOn = async (createdAt: string) => {
    const id = await createPro();
    await db.professional.update({ where: { id }, data: { createdAt: new Date(createdAt) } });
    return id;
  };
  /** Paie, et vérifie que l'aperçu disait déjà ce que la fiche montre ensuite. */
  const payAndCheck = async (id: string, date: string, overrides: Partial<PaymentState["values"]> = {}) => {
    const { preview, sent } = await fillPayment(id, date, { receivedOn: date.slice(0, 10), ...overrides });
    const outcome = await submitPayment(on(date), id, sent);
    expect(outcome.kind).toBe("SAVED");
    const { status } = (await forAdmin(db).findProfessional(id, on(date)))!;
    expect(preview!.sentence).toContain(`→ ${formatAdminDate(status.dueOn!)}.`);
    expect(preview!.sentence).toContain(`${ADMIN_TEXTS.status[status.state]}.`);
    expect(preview!.planText).toBe(planText(status));
    return (outcome as { targetId: string }).targetId;
  };

  it("jour de référence 31 : 28 février, 31 mars, 30 avril ; l'annulation le rend", async () => {
    const id = await createdOn("2027-01-01T09:00:00Z");
    const seen = [];
    let last = "";
    for (let month = 0; month < 3; month += 1) {
      last = await payAndCheck(id, "2027-01-15");
      seen.push((await situation(id, "2027-01-15"))[0]);
    }
    expect(seen).toEqual(["2027-02-28", "2027-03-31", "2027-04-30"]);
    const { shownEffect } = (await voidPreview(id, last, "2027-01-15"))!;
    await submitVoidEntry(on("2027-01-15"), id, last, voidSent(shownEffect));
    expect(await situation(id, "2027-01-15")).toEqual(["2027-03-31", "ACTIVE"]);
    await payAndCheck(id, "2027-01-15");
    expect(await situation(id, "2027-01-15")).toEqual(["2027-04-30", "ACTIVE"]);
  });

  it("29 février : atteint en 2028, puis 28 février 2029 pour un an", async () => {
    const id = await createdOn("2028-01-01T09:00:00Z");
    await payAndCheck(id, "2028-01-15");
    expect(await situation(id, "2028-01-15")).toEqual(["2028-02-29", "ACTIVE"]);
    await payAndCheck(id, "2028-02-29", { months: "12" });
    expect(await situation(id, "2028-02-29")).toEqual(["2029-02-28", "ACTIVE"]);
  });

  it("noté le 29 février après la suspension : un an, puis un mois", async () => {
    const id = await createdOn("2028-01-01T09:00:00Z");
    expect(await situation(id, "2028-02-29")).toEqual(["2028-01-31", "SUSPENDED_UNPAID"]);
    await payAndCheck(id, "2028-02-29", { months: "12" });
    expect(await situation(id, "2028-02-29")).toEqual(["2029-02-28", "ACTIVE"]);
    await payAndCheck(id, "2028-02-29");
    expect(await situation(id, "2028-02-29")).toEqual(["2029-03-29", "ACTIVE"]);
  });

  it("dernier instant de grâce, puis première seconde de suspension", async () => {
    const [inGrace, tooLate] = [await createPro(), await createPro()];
    await payAndCheck(inGrace, "2027-02-11T23:59:59.999Z");
    expect(await situation(inGrace, "2027-02-12")).toEqual(["2027-03-04", "ACTIVE"]);
    await payAndCheck(tooLate, "2027-02-12T00:00:00Z");
    expect(await situation(tooLate, "2027-02-12")).toEqual(["2027-03-12", "ACTIVE"]);
  });

  it("suspendu à la main : l'échéance avance, l'état reste, l'annulation la rend", async () => {
    const id = await createPro();
    await forAdminUpToDate(db).suspend(on("2027-01-20"), id, { reason: "Litige" });
    const entryId = await payAndCheck(id, "2027-01-20", { plan: "WITHOUT_VIDEO" });
    expect(await situation(id, "2027-01-20")).toEqual(["2027-03-04", "SUSPENDED_MANUALLY"]);
    const preview = (await voidPreview(id, entryId, "2027-01-20"))!;
    expect(preview).toMatchObject({ warnings: [], infos: [] });
    await submitVoidEntry(on("2027-01-20"), id, entryId, voidSent(preview.shownEffect));
    expect(await situation(id, "2027-01-20")).toEqual(["2027-02-04", "SUSPENDED_MANUALLY"]);
  });

  it("deux onglets, même paiement, au même instant : un seul noté, l'autre montre la suite", async () => {
    const id = await createPro();
    const tabs = await Promise.all([1, 2].map(() => fillPayment(id, "2027-01-20")));
    const outcomes = await Promise.all(tabs.map(({ sent }) => submitPayment(on("2027-01-20"), id, sent)));
    expect(outcomes.map(({ kind }) => kind).sort()).toEqual(["FORM", "SAVED"]);
    const refused = formOf(outcomes.find(({ kind }) => kind === "FORM")!);
    expect(refused.status).toBe("CHANGED");
    expect(plain(refused.preview!.sentence)).toContain("4 mars 2027 → 4 avril 2027");
    expect(await count(id)).toEqual({ entries: 1, voided: 0, actions: 1 });
  });
});

describe("annuler une ligne", () => {
  it("ligne d'un autre compte, ou compte en suppression : refusée, rien d'annulé (CA8, CA11)", async () => {
    const [id, other] = [await createPro(), await createPro()];
    const entryId = await pay(id, "2027-01-20");
    const otherEntryId = await pay(other, "2027-01-20");
    const { shownEffect } = (await voidPreview(id, entryId, "2027-01-20"))!;
    const send = (target: string) => submitVoidEntry(on("2027-01-20"), id, target, voidSent(shownEffect));
    expect(await voidPreview(id, otherEntryId, "2027-01-20")).toBeNull();
    expect(await send(otherEntryId)).toEqual({ kind: "SITUATION_CHANGED" });
    await forProfessional(db, id).requestAccountDeletion(on("2027-01-20").now);
    expect(await send(entryId)).toEqual({ kind: "SITUATION_CHANGED" });
    expect(await count(id)).toMatchObject({ voided: 0 });
    expect(await count(other)).toMatchObject({ voided: 0 });
  });

  it("exemple de US-A5 : « 1 an » par erreur, annulé, puis « 1 mois »", async () => {
    const id = await createPro();
    const wrong = await pay(id, "2027-01-20", { months: "12" });
    const preview = (await voidPreview(id, wrong, "2027-01-20"))!;
    expect(plain(preview.sentence)).toBe("L'échéance reviendra au 4 février 2027. État : Essai.");
    expect(preview).toMatchObject({ warnings: [], infos: [] });
    expect(await submitVoidEntry(on("2027-01-20"), id, wrong, voidSent(preview.shownEffect))).toEqual({
      kind: "SAVED",
      targetId: wrong,
    });
    await pay(id, "2027-01-20");
    const record = await forAdmin(db).findProfessional(id, on("2027-01-20"));
    expect(record!.status).toMatchObject({ state: "ACTIVE", dueOn: Date.parse("2027-03-04T00:00:00Z") });
    expect(record!.entries.find((entry) => entry.id === wrong)).toMatchObject({
      voidReason: "Erreur de durée",
    });
    // Aucun e-mail pour une annulation (CA8).
    expect(await db.subscriptionNotice.count({ where: { professionalId: id } })).toBe(0);
  });

  it("dit que le compte se ferme, et qu'un e-mail peut suivre (CA8, CA18)", async () => {
    const id = await createPro();
    const entryId = await pay(id, "2027-02-20");
    const preview = (await voidPreview(id, entryId, "2027-02-20"))!;
    expect(plain(preview.sentence)).toBe("L'échéance reviendra au 4 février 2027. État : Suspendu (impayé).");
    expect(preview.warnings).toEqual([ADMIN_TEXTS.cancelEntry.suspends]);
    expect(preview.infos).toEqual([ADMIN_TEXTS.cancelEntry.emailMayFollow]);
  });

  it("activation de la visio : l'échéance ne change pas, la visio ferme (CA16)", async () => {
    const id = await createPro();
    await pay(id, "2027-01-20", { plan: "WITHOUT_VIDEO" });
    const { targetId } = await forAdminUpToDate(db).activateVideo(on("2027-02-10"), id, {
      submissionKey: randomUUID(),
      reason: "Complément",
    });
    const preview = (await voidPreview(id, targetId, "2027-02-10"))!;
    expect(plain(preview.sentence)).toBe("L'échéance ne change pas. État : Actif.");
    expect(plain(preview.planText)).toBe("Formule : Sans visio");
    expect(preview.warnings).toEqual([ADMIN_TEXTS.cancelEntry.videoCloses]);
    expect(
      await submitVoidEntry(on("2027-02-10"), id, targetId, voidSent(preview.shownEffect)),
    ).toMatchObject({
      kind: "SAVED",
    });
  });

  it("activation notée pendant l'essai : l'annuler ne ferme pas la visio, aucun avertissement", async () => {
    const id = await createPro();
    await pay(id, "2027-01-20", { plan: "WITHOUT_VIDEO" });
    const { targetId } = await forAdminUpToDate(db).activateVideo(on("2027-01-21"), id, {
      submissionKey: randomUUID(),
      reason: "Complément",
    });
    expect((await voidPreview(id, targetId, "2027-01-21"))!.warnings).toEqual([]);
  });

  it("motif vide ou trop long : dit à côté du champ, saisie gardée (CA8, CA19)", async () => {
    const id = await createPro();
    const entryId = await pay(id, "2027-01-20");
    const { shownEffect } = (await voidPreview(id, entryId, "2027-01-20"))!;
    for (const [reason, text] of [
      [" \u00a0", ADMIN_TEXTS.reason.required],
      ["é".repeat(501), ADMIN_TEXTS.error.textTooLong(500)],
    ] as const) {
      const outcome = await submitVoidEntry(on("2027-01-20"), id, entryId, voidSent(shownEffect, reason));
      expect(formOf(outcome)).toMatchObject({
        status: "INVALID",
        values: { reason },
        errors: { reason: text },
        preview: { shownEffect },
      });
    }
    expect(await count(id)).toMatchObject({ voided: 0 });
  });

  it("deux envois simultanés : une annulation, l'autre montre la fiche à jour (CA5)", async () => {
    const id = await createPro();
    const entryId = await pay(id, "2027-01-20");
    const sent = voidSent((await voidPreview(id, entryId, "2027-01-20"))!.shownEffect);
    const outcomes = await Promise.all(
      [1, 2].map(() => submitVoidEntry(on("2027-01-20"), id, entryId, sent)),
    );
    expect(outcomes.map(({ kind }) => kind).sort()).toEqual(["SAVED", "UP_TO_DATE"]);
    expect(await count(id)).toEqual({ entries: 1, voided: 1, actions: 2 });
  });

  it("suspendu à la main entre-temps : nouvel effet montré ; autre ligne notée : retour à la fiche (CA9)", async () => {
    const id = await createPro();
    const entryId = await pay(id, "2027-01-20");
    const sent = voidSent((await voidPreview(id, entryId, "2027-01-20"))!.shownEffect);
    await forAdminUpToDate(db).suspend(on("2027-01-20"), id, { reason: "Litige" });
    const state = formOf(await submitVoidEntry(on("2027-01-20"), id, entryId, sent));
    expect(state).toMatchObject({ status: "CHANGED", values: sent.values });
    expect(plain(state.preview!.sentence)).toContain("État : Suspendu à la main.");

    await pay(id, "2027-01-20");
    expect(await submitVoidEntry(on("2027-01-20"), id, entryId, sent)).toEqual({ kind: "SITUATION_CHANGED" });
    expect(await voidPreview(id, entryId, "2027-01-20")).toBeNull();
    expect(await count(id)).toMatchObject({ entries: 2, voided: 0 });
  });
});

function emailOutbox(failure: Error | null = null) {
  const messages: EmailMessage[] = [];
  const sender: EmailSender = {
    async send(message) {
      if (failure) throw failure;
      messages.push(message);
    },
  };
  return { messages, sender };
}

const emailDependencies = (
  { sender }: { sender: EmailSender },
  date = "2027-01-20",
): Parameters<typeof sendPaymentReceivedEmail>[0] => ({
  db,
  admin: forAdmin(db),
  opening: SUBSCRIPTION_OPEN,
  contact: "contact@example.invalid",
  getSender: () => sender,
  clock: () => on(date).now,
});

const noticesOf = (professionalId: string) =>
  db.subscriptionNotice.findMany({
    where: { professionalId },
    select: { kind: true, eventKey: true, status: true, attempts: true },
  });

describe("e-mail « paiement reçu » (CA7, CA14)", () => {
  it("dit le montant, le moyen, les dates et la formule ; noté comme envoyé", async () => {
    const id = await createPro();
    const entryId = await pay(id, "2027-01-20", { plan: "WITHOUT_VIDEO", amount: "12,34" });
    const outbox = emailOutbox();
    await sendPaymentReceivedEmail(emailDependencies(outbox), id, entryId);
    expect(outbox.messages).toHaveLength(1);
    const text = plain(outbox.messages[0]!.text)!;
    for (const part of ["12,34 DH", "20 janvier 2027", "4 mars 2027", "4 février 2027"]) {
      expect(text).toContain(part);
    }
    expect(await noticesOf(id)).toEqual([
      { kind: "PAYMENT_RECEIVED", eventKey: entryId, status: "SENT", attempts: 1 },
    ]);
  });

  it("dans la langue du professionnel", async () => {
    const id = await createPro({ locale: "ar" });
    const entryId = await pay(id, "2027-01-20");
    const outbox = emailOutbox();
    await sendPaymentReceivedEmail(emailDependencies(outbox), id, entryId);
    expect(outbox.messages[0]).toMatchObject({ locale: "ar" });
    expect(outbox.messages[0]!.text).toContain("درهم");
  });

  it("échec : le paiement reste noté, l'échec se voit dans la fiche, aucun second essai", async () => {
    const id = await createPro();
    const entryId = await pay(id, "2027-01-20");
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const failing = emailOutbox(new EmailSendError("UNAVAILABLE", "panne"));
    await sendPaymentReceivedEmail(emailDependencies(failing), id, entryId);
    const outbox = emailOutbox();
    await sendPaymentReceivedEmail(emailDependencies(outbox), id, entryId);
    log.mockRestore();
    expect(outbox.messages).toEqual([]);
    expect(await noticesOf(id)).toMatchObject([{ status: "FAILED", attempts: 1 }]);
    const record = await forAdmin(db).findProfessional(id, on("2027-01-20"));
    expect(record!.unsentNotices).toMatchObject([{ kind: "PAYMENT_RECEIVED", outcome: "FAILED" }]);
    expect(record!.status.state).toBe("ACTIVE");
  });

  it.each([
    ["adresse non prouvée", { isEmailProven: false }, {}],
    ["adresse de contact absente", {}, { contact: null }],
    [
      "service mal réglé",
      {},
      {
        getSender: () => {
          throw new Error("réglage");
        },
      },
    ],
  ])("%s : rien ne part, l'échec est noté", async (_, pro, overrides) => {
    const id = await createPro(pro);
    const entryId = await pay(id, "2027-01-20");
    const outbox = emailOutbox();
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await sendPaymentReceivedEmail({ ...emailDependencies(outbox), ...overrides }, id, entryId);
    log.mockRestore();
    expect(outbox.messages).toEqual([]);
    expect(await noticesOf(id)).toMatchObject([{ status: "FAILED" }]);
  });

  it("paiement déjà annulé : aucun e-mail", async () => {
    const id = await createPro();
    const entryId = await pay(id, "2027-01-20");
    const { shownEffect } = (await voidPreview(id, entryId, "2027-01-20"))!;
    await submitVoidEntry(on("2027-01-20"), id, entryId, voidSent(shownEffect));
    const outbox = emailOutbox();
    await sendPaymentReceivedEmail(emailDependencies(outbox), id, entryId);
    expect(outbox.messages).toEqual([]);
    expect(await noticesOf(id)).toEqual([]);
  });

  it("base en panne : ne lève pas, le paiement est déjà noté", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const outbox = emailOutbox();
    const admin = { ...forAdmin(db), findProfessional: () => Promise.reject(new Error("panne")) };
    await expect(
      sendPaymentReceivedEmail({ ...emailDependencies(outbox), admin }, randomUUID(), randomUUID()),
    ).resolves.toBeUndefined();
    log.mockRestore();
  });
});
