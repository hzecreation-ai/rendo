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
import { type SubscriptionPlan, isVideoBookingOpen } from "@rdv/domain";
import { type EmailMessage, type EmailSender, EmailSendError } from "@rdv/integrations";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { ActionOutcome, AdminActionDependencies, SentAction } from "./action-flow";
import { ADMIN_TEXTS } from "./admin-texts";
import { previewExtensionEffect, submitExtension } from "./extension-flow";
import { sendManualSuspensionEmail } from "./subscription-email-sender";
import {
  submitReactivation,
  submitSuspension,
  toReactivationPreview,
  toSuspensionPreview,
} from "./suspension-flow";
import { submitVideoActivation, toVideoPreview } from "./video-flow";
import { toVoidPreview } from "./void-entry-flow";

// Ticket 059-n : prolonger, suspendre, réactiver, activer la visio et l'e-mail « suspendu à la main », sur une vraie base.
// Professionnel type : profil du 5 janvier 2027, essai jusqu'au 4 février, grâce jusqu'au 11, suspendu le 12. Toutes les
// dates attendues sont calculées à la main (besoins 10.3 et 10.3 bis).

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

type Opening = AdminActionDependencies["opening"];
const on = (date: string, opening: Opening = SUBSCRIPTION_OPEN) => ({
  admin: forAdmin(db),
  actorUserId: "00000000-0000-4000-8000-000000000001",
  opening,
  now: new Date(date.includes("T") ? date : `${date}T12:00:00Z`),
});
const plain = (text: string | null | undefined) => text?.replace(/[\u00A0\u202F]/g, " ") ?? null;

async function createPro({
  createdOn = "2027-01-05",
  isEmailProven = true,
  locale = "fr" as "fr" | "ar",
} = {}): Promise<string> {
  const { id } = await createTestProfessional(db, { displayName: "Studio Exemple" });
  await db.professional.update({
    where: { id },
    data: {
      createdAt: new Date(`${createdOn}T09:00:00Z`),
      locale,
      user: { update: { emailVerified: isEmailProven } },
    },
  });
  return id;
}

const pay = (id: string, date: string, plan: SubscriptionPlan = "WITHOUT_VIDEO", months = 1) =>
  forAdminUpToDate(db).recordPayment(on(date), id, {
    submissionKey: randomUUID(),
    plan,
    months,
    amountCentimes: 1234,
    method: "CASH",
    receivedOn: Date.parse(date.slice(0, 10)),
    note: null,
  });

const recordOf = async (id: string, date: string, opening?: Opening) =>
  (await forAdmin(db).findProfessional(id, on(date, opening)))!;
/** Échéance et état de la fiche. */
const situation = async (id: string, date: string) => {
  const { status } = await recordOf(id, date);
  return [new Date(status.dueOn!).toISOString().slice(0, 10), status.state];
};
const count = async (professionalId: string) => ({
  entries: await db.subscriptionEntry.count({ where: { professionalId } }),
  suspensions: await db.subscriptionSuspension.count({ where: { professionalId } }),
  actions: await db.adminAction.count({ where: { professionalId } }),
});
const NOTHING = { entries: 0, suspensions: 0, actions: 0 };

function formOf<State>(outcome: ActionOutcome<State>): State {
  if (outcome.kind !== "FORM") throw new Error(`Formulaire attendu, reçu : ${outcome.kind}`);
  return outcome.state;
}

const sentWith = <Field extends string>(
  shownEffect: string | undefined,
  values: Record<Field, string>,
): SentAction<Field> => ({ values, shownEffect: shownEffect ?? "", submissionKey: randomUUID() });

// Chaque action, préparée comme par son écran.
async function fillExtension(id: string, date: string, days: string, reason = "Geste") {
  const preview = await previewExtensionEffect(on(date), id, { days });
  return { preview, sent: sentWith(preview?.shownEffect, { days, reason }) };
}
async function fillSuspension(id: string, date: string, opening?: Opening, reason = "Litige privé") {
  const preview = toSuspensionPreview(await recordOf(id, date, opening), on(date).now);
  return { preview, sent: sentWith(preview?.shownEffect, { reason }) };
}
async function fillReactivation(id: string, date: string, opening?: Opening) {
  const preview = toReactivationPreview(await recordOf(id, date, opening), on(date).now);
  return { preview, sent: sentWith<never>(preview?.shownEffect, {}) };
}
async function fillVideo(id: string, date: string, reason = "Complément réglé") {
  const preview = toVideoPreview(await recordOf(id, date), on(date).now);
  return { preview, sent: sentWith(preview?.shownEffect, { reason }) };
}
async function suspend(id: string, date: string) {
  const { sent } = await fillSuspension(id, date);
  const outcome = await submitSuspension(on(date), id, sent);
  if (outcome.kind !== "SAVED") throw new Error(`Suspension non enregistrée : ${outcome.kind}`);
  return outcome.targetId;
}

describe("prolonger (CA1)", () => {
  it.each([
    {
      cas: "essai",
      date: "2027-01-20",
      days: "10",
      sentence: "Échéance : 4 février 2027 → 14 février 2027. État : Essai.",
      plan: "Visio comprise pendant l'essai",
      submit: "Prolonger jusqu'au 14 février 2027",
      after: ["2027-02-14", "TRIAL"],
    },
    {
      cas: "suspendu pour impayé : à partir d'aujourd'hui, fin de février passée",
      date: "2027-02-20",
      days: "10",
      sentence: "Échéance : 4 février 2027 → 2 mars 2027. État : Essai.",
      plan: "Visio comprise pendant l'essai",
      submit: "Prolonger jusqu'au 2 mars 2027",
      after: ["2027-03-02", "TRIAL"],
    },
    {
      cas: "trop peu de jours : toujours en grâce",
      date: "2027-02-08",
      days: "1",
      sentence: "Échéance : 4 février 2027 → 5 février 2027. État : En grâce.",
      plan: null,
      submit: "Prolonger jusqu'au 5 février 2027",
      after: ["2027-02-05", "GRACE"],
    },
    {
      cas: "dernier instant de grâce : à partir de l'échéance",
      date: "2027-02-11T23:59:59.999Z",
      days: "25",
      sentence: "Échéance : 4 février 2027 → 1er mars 2027. État : Essai.",
      plan: "Visio comprise pendant l'essai",
      submit: "Prolonger jusqu'au 1er mars 2027",
      after: ["2027-03-01", "TRIAL"],
    },
    {
      cas: "minuit, heure du Maroc : à partir d'aujourd'hui",
      date: "2027-02-12T00:00:00Z",
      days: "25",
      sentence: "Échéance : 4 février 2027 → 9 mars 2027. État : Essai.",
      plan: "Visio comprise pendant l'essai",
      submit: "Prolonger jusqu'au 9 mars 2027",
      after: ["2027-03-09", "TRIAL"],
    },
    {
      cas: "365 jours",
      date: "2027-01-20",
      days: "365",
      sentence: "Échéance : 4 février 2027 → 4 février 2028. État : Essai.",
      plan: "Visio comprise pendant l'essai",
      submit: "Prolonger jusqu'au 4 février 2028",
      after: ["2028-02-04", "TRIAL"],
    },
  ])("$cas : l'effet montré est celui enregistré", async ({ date, days, sentence, plan, submit, after }) => {
    const id = await createPro();
    const { preview, sent } = await fillExtension(id, date, days);
    expect(plain(preview!.sentence)).toBe(sentence);
    expect(plain(preview!.planText)).toBe(plan);
    expect(preview).toMatchObject({ intro: null, submitText: submit, warnings: [], infos: [] });
    expect(await submitExtension(on(date), id, sent)).toMatchObject({ kind: "SAVED" });
    expect(await situation(id, date)).toEqual(after);
    expect(await count(id)).toEqual({ entries: 1, suspensions: 0, actions: 1 });
    expect(await db.subscriptionNotice.count({ where: { professionalId: id } })).toBe(0);
  });

  it("essai déjà suivi d'un paiement « Sans visio » : la visio garde sa date, le reste avance", async () => {
    const id = await createPro();
    await pay(id, "2027-01-20");
    const { preview } = await fillExtension(id, "2027-01-25", "10");
    expect(plain(preview!.sentence)).toBe("Échéance : 4 mars 2027 → 14 mars 2027. État : Actif.");
    expect(plain(preview!.planText)).toBe("Formule : Avec visio jusqu'au 4 février 2027, puis Sans visio");
  });

  it("fins de mois : le jour de référence devient celui de la nouvelle échéance", async () => {
    // Essai jusqu'au 31 janvier 2027 ; + 28 jours : 28 février ; un mois : 28 mars, et non le 31.
    const id = await createPro({ createdOn: "2027-01-01" });
    await submitExtension(on("2027-01-15"), id, (await fillExtension(id, "2027-01-15", "28")).sent);
    expect(await situation(id, "2027-01-15")).toEqual(["2027-02-28", "TRIAL"]);
    await pay(id, "2027-01-15");
    expect(await situation(id, "2027-01-15")).toEqual(["2027-03-28", "ACTIVE"]);
    // Année bissextile : 31 janvier 2028 + 29 jours : 29 février ; un an : 28 février 2029.
    const leap = await createPro({ createdOn: "2028-01-01" });
    await submitExtension(on("2028-01-15"), leap, (await fillExtension(leap, "2028-01-15", "29")).sent);
    expect(await situation(leap, "2028-01-15")).toEqual(["2028-02-29", "TRIAL"]);
    await pay(leap, "2028-01-15", "WITH_VIDEO", 12);
    expect(await situation(leap, "2028-01-15")).toEqual(["2029-02-28", "ACTIVE"]);
  });

  it("l'annuler rend l'échéance d'avant (CA7)", async () => {
    const id = await createPro();
    const outcome = await submitExtension(
      on("2027-02-20"),
      id,
      (await fillExtension(id, "2027-02-20", "10")).sent,
    );
    const entryId = (outcome as { targetId: string }).targetId;
    const preview = toVoidPreview(await recordOf(id, "2027-02-21"), entryId, on("2027-02-21").now)!;
    expect(plain(preview.sentence)).toBe("L'échéance reviendra au 4 février 2027. État : Suspendu (impayé).");
    expect(preview.warnings).toEqual([ADMIN_TEXTS.cancelEntry.suspends]);
  });

  it.each(["", "0", "366", "-1", "1,5", "dix"])("« %s » jours : refusé, saisie gardée", async (days) => {
    const id = await createPro();
    const { preview, sent } = await fillExtension(id, "2027-01-20", days, " ");
    expect(preview).toBeNull();
    expect(formOf(await submitExtension(on("2027-01-20"), id, sent))).toMatchObject({
      status: "INVALID",
      values: { days, reason: " " },
      errors: { days: ADMIN_TEXTS.extend.error.days, reason: ADMIN_TEXTS.reason.required },
      preview: null,
    });
    expect(await count(id)).toEqual(NOTHING);
  });

  it("envoyé avant l'aperçu : il est montré, rien n'est enregistré", async () => {
    const id = await createPro();
    const { preview, sent } = await fillExtension(id, "2027-01-20", "10");
    const state = formOf(await submitExtension(on("2027-01-20"), id, { ...sent, shownEffect: "" }));
    expect(state).toMatchObject({ status: "PREVIEWED", values: sent.values, preview });
    expect(await count(id)).toEqual(NOTHING);
  });

  it("réponse perdue : même envoi reconnu ; saisie corrigée, la première prolongation se voit", async () => {
    const id = await createPro();
    const { sent } = await fillExtension(id, "2027-01-20", "10");
    const first = await submitExtension(on("2027-01-20"), id, sent);
    expect(await submitExtension(on("2027-01-20"), id, sent)).toEqual(first);
    const corrected = { ...sent, values: { ...sent.values, days: "5" } };
    const state = formOf(await submitExtension(on("2027-01-20"), id, corrected));
    expect(state).toMatchObject({ status: "CHANGED", values: corrected.values });
    expect(state.submissionKey).not.toBe(sent.submissionKey);
    expect(plain(state.preview!.sentence)).toContain("14 février 2027 → 19 février 2027");
    expect(await count(id)).toMatchObject({ entries: 1 });
  });

  it("aperçu avant minuit, envoi après : nouvel effet montré, puis enregistré", async () => {
    const id = await createPro();
    const { sent } = await fillExtension(id, "2027-02-20T23:59:59Z", "10");
    const state = formOf(await submitExtension(on("2027-02-21T00:00:01Z"), id, sent));
    expect(state).toMatchObject({ status: "CHANGED", values: sent.values });
    expect(plain(state.preview!.submitText)).toBe("Prolonger jusqu'au 3 mars 2027");
    const again = { ...sent, shownEffect: state.preview!.shownEffect };
    expect(await submitExtension(on("2027-02-21T00:00:02Z"), id, again)).toMatchObject({ kind: "SAVED" });
  });
});

describe("activer la visio (CA9)", () => {
  it.each([
    ["dernier instant de l'essai : déjà ouverte", "2027-02-04T23:59:59.999Z", true],
    ["premier instant sans visio", "2027-02-05T00:00:00Z", false],
    ["dernier jour de la période", "2027-03-04T23:59:59.999Z", false],
  ])("%s", async (_, date, isAlreadyOpen) => {
    const id = await createPro();
    await pay(id, "2027-01-20");
    const { preview, sent } = await fillVideo(id, date);
    const { video } = ADMIN_TEXTS;
    expect(preview).toMatchObject({
      intro: (isAlreadyOpen ? video.effectAlreadyOpen : video.effect)("4 mars 2027"),
      sentence: null,
      planText: null,
      warnings: [],
      infos: [],
      submitText: "Activer la visio jusqu'au 4 mars 2027",
    });
    const outcome = await submitVideoActivation(on(date), id, sent);
    expect(outcome).toMatchObject({ kind: "SAVED" });
    expect(await situation(id, "2027-03-04")).toEqual(["2027-03-04", "ACTIVE"]);
    expect(isVideoBookingOpen((await recordOf(id, "2027-03-04T23:59:59.999Z")).status)).toBe(true);
    expect(await db.subscriptionNotice.count({ where: { professionalId: id } })).toBe(0);
    // L'annuler ne ferme la visio que si rien d'autre ne la garde ouverte.
    const { targetId } = outcome as { targetId: string };
    const voiding = toVoidPreview(await recordOf(id, date), targetId, on(date).now)!;
    expect(voiding.warnings).toEqual(isAlreadyOpen ? [] : [ADMIN_TEXTS.cancelEntry.videoCloses]);
  });

  it("aperçu au dernier instant de l'essai, envoi après minuit : l'effet dit maintenant qu'elle s'ouvre", async () => {
    const id = await createPro();
    await pay(id, "2027-01-20");
    const { preview, sent } = await fillVideo(id, "2027-02-04T23:59:59.999Z");
    expect(preview!.intro).toBe(ADMIN_TEXTS.video.effectAlreadyOpen("4 mars 2027"));
    const state = formOf(await submitVideoActivation(on("2027-02-05T00:00:00Z"), id, sent));
    expect(state).toMatchObject({
      status: "CHANGED",
      values: sent.values,
      preview: { intro: ADMIN_TEXTS.video.effect("4 mars 2027") },
    });
    expect(await count(id)).toMatchObject({ entries: 1 });
  });

  it("« Avec visio » suivi d'un mois « Sans visio » déjà payé : déjà ouverte, puis gardée jusqu'au bout", async () => {
    const id = await createPro();
    await pay(id, "2027-01-20", "WITH_VIDEO");
    await pay(id, "2027-02-10");
    const { preview, sent } = await fillVideo(id, "2027-02-15");
    expect(preview!.intro).toBe(ADMIN_TEXTS.video.effectAlreadyOpen("4 avril 2027"));
    expect(await submitVideoActivation(on("2027-02-15"), id, sent)).toMatchObject({ kind: "SAVED" });
    const { status } = await recordOf(id, "2027-03-20");
    expect(status).toMatchObject({ state: "ACTIVE", isVideoIncluded: true, nextVideoChange: null });
    expect((await fillVideo(id, "2027-03-20")).preview).toBeNull();
  });

  it("un mois d'avance : jusqu'à la dernière échéance payée", async () => {
    const id = await createPro();
    await pay(id, "2027-01-20");
    await pay(id, "2027-02-10");
    expect((await fillVideo(id, "2027-02-15")).preview!.intro).toBe(ADMIN_TEXTS.video.effect("4 avril 2027"));
  });

  it("essai, grâce, impayé, à la main, ou déjà avec visio : ni écran ni enregistrement", async () => {
    const [trial, withoutVideo, withVideo, suspended] = [
      await createPro(),
      await createPro(),
      await createPro(),
      await createPro(),
    ];
    await pay(withoutVideo, "2027-01-20");
    await pay(withVideo, "2027-01-20", "WITH_VIDEO");
    await pay(suspended, "2027-01-20");
    const { sent } = await fillVideo(suspended, "2027-02-15");
    await suspend(suspended, "2027-02-15");
    for (const [id, date] of [
      [trial, "2027-01-20"],
      [withoutVideo, "2027-03-05"],
      [withoutVideo, "2027-03-12"],
      [withVideo, "2027-02-15"],
      [suspended, "2027-02-15"],
    ] as const) {
      const before = await count(id);
      expect((await fillVideo(id, date)).preview, date).toBeNull();
      expect(await submitVideoActivation(on(date), id, sent), date).toEqual({ kind: "SITUATION_CHANGED" });
      expect(await count(id)).toEqual(before);
    }
  });
});

describe("suspendre et réactiver (CA2 à CA5)", () => {
  const { effect, noEmail, emailMayFollow, stillUnpaid } = ADMIN_TEXTS.reactivate;
  const REOPENS_QUIETLY = [`${effect} ${noEmail}`];

  it("suspendre : effet dit, échéance inchangée ; réactiver : aucun jour rendu, aucun e-mail", async () => {
    const id = await createPro();
    const { preview } = await fillSuspension(id, "2027-01-20");
    expect(preview).toMatchObject({ intro: ADMIN_TEXTS.suspend.effect, sentence: null, submitText: null });
    await suspend(id, "2027-01-20");
    expect(await situation(id, "2027-01-20")).toEqual(["2027-02-04", "SUSPENDED_MANUALLY"]);
    expect((await fillSuspension(id, "2027-01-20")).preview).toBeNull();

    const lifting = await fillReactivation(id, "2027-01-27");
    expect(plain(lifting.preview!.intro)).toBe("Échéance : 4 février 2027");
    expect(lifting.preview).toMatchObject({ warnings: [], infos: REOPENS_QUIETLY });
    expect(await submitReactivation(on("2027-01-27"), id, lifting.sent)).toMatchObject({ kind: "SAVED" });
    expect(await situation(id, "2027-01-27")).toEqual(["2027-02-04", "TRIAL"]);
    expect((await fillReactivation(id, "2027-01-27")).preview).toBeNull();
    expect(await db.subscriptionNotice.count({ where: { professionalId: id } })).toBe(0);
  });

  it("réactiver au dernier instant de grâce rouvre ; à minuit, reste impayé, et l'écran le redit", async () => {
    const id = await createPro();
    await suspend(id, "2027-02-01");
    const last = await fillReactivation(id, "2027-02-11T23:59:59.999Z");
    expect(last.preview).toMatchObject({ warnings: [], infos: [effect, emailMayFollow] });
    const state = formOf(await submitReactivation(on("2027-02-12T00:00:00Z"), id, last.sent));
    expect(state).toMatchObject({
      status: "CHANGED",
      preview: { warnings: [stillUnpaid], infos: [emailMayFollow] },
    });
    const again = { ...last.sent, shownEffect: state.preview!.shownEffect };
    expect(await submitReactivation(on("2027-02-12T00:00:01Z"), id, again)).toMatchObject({ kind: "SAVED" });
    expect(await situation(id, "2027-02-12")).toEqual(["2027-02-04", "SUSPENDED_UNPAID"]);
  });

  it.each([
    ["échéance dans 8 jours, dernier instant", "2027-01-27T23:59:59.999Z", [], REOPENS_QUIETLY],
    ["échéance dans 7 jours", "2027-01-28T00:00:00Z", [], [effect, emailMayFollow]],
    ["jour de l'échéance", "2027-02-04T23:59:59.999Z", [], [effect, emailMayFollow]],
    ["grâce", "2027-02-05T00:00:00Z", [], [effect, emailMayFollow]],
    ["impayé", "2027-02-12T00:00:00Z", [stillUnpaid], [emailMayFollow]],
  ])("réactiver, e-mail annoncé ou non : %s", async (_, date, warnings, infos) => {
    const id = await createPro();
    await suspend(id, "2027-01-20");
    const { preview, sent } = await fillReactivation(id, date);
    expect(preview).toMatchObject({ warnings, infos });
    expect(await submitReactivation(on(date), id, sent)).toMatchObject({ kind: "SAVED" });
  });

  it("« aucun e-mail » promis avant minuit, faux après : rien d'enregistré, l'écran le redit", async () => {
    const id = await createPro();
    await suspend(id, "2027-01-20");
    const { sent } = await fillReactivation(id, "2027-01-27T23:59:59.999Z");
    const state = formOf(await submitReactivation(on("2027-01-28T00:00:00Z"), id, sent));
    expect(state).toMatchObject({ status: "CHANGED", preview: { infos: [effect, emailMayFollow] } });
    expect(await count(id)).toMatchObject({ actions: 1 });
    const again = { ...sent, shownEffect: state.preview!.shownEffect };
    expect(await submitReactivation(on("2027-01-28T00:00:01Z"), id, again)).toMatchObject({ kind: "SAVED" });
  });

  it("avant l'ouverture : les deux sont possibles, sans échéance ; prolonger et activer, non (CA3)", async () => {
    const id = await createPro();
    const context = on("2027-01-20", SUBSCRIPTION_NOT_OPEN);
    const extending = sentWith("rien", { days: "10", reason: "Geste" });
    expect(await submitExtension(context, id, extending)).toEqual({ kind: "SITUATION_CHANGED" });
    expect(await previewExtensionEffect(context, id, { days: "10" })).toBeNull();
    const suspending = await fillSuspension(id, "2027-01-20", SUBSCRIPTION_NOT_OPEN);
    expect(await submitSuspension(context, id, suspending.sent)).toMatchObject({ kind: "SAVED" });
    const lifting = await fillReactivation(id, "2027-01-20", SUBSCRIPTION_NOT_OPEN);
    expect(lifting.preview).toMatchObject({ intro: null, infos: REOPENS_QUIETLY });
    expect(await submitReactivation(context, id, lifting.sent)).toMatchObject({ kind: "SAVED" });
  });

  it("suspendre après un changement : retour à la fiche, qui le montre ; rien d'enregistré", async () => {
    const id = await createPro();
    const { sent } = await fillSuspension(id, "2027-01-20");
    await pay(id, "2027-01-20");
    expect(await submitSuspension(on("2027-01-20"), id, sent)).toEqual({ kind: "SITUATION_CHANGED" });
    expect(await count(id)).toMatchObject({ suspensions: 0, actions: 1 });
  });

  it("suspendre : aperçu le dernier jour de grâce, envoi après minuit : retour à la fiche, puis possible", async () => {
    const id = await createPro();
    const { sent } = await fillSuspension(id, "2027-02-11T23:59:59.999Z");
    const midnight = "2027-02-12T00:00:00Z";
    expect(await submitSuspension(on(midnight), id, sent)).toEqual({ kind: "SITUATION_CHANGED" });
    expect(await count(id)).toEqual(NOTHING);
    await suspend(id, midnight);
    expect(await situation(id, midnight)).toEqual(["2027-02-04", "SUSPENDED_MANUALLY"]);
  });

  it("prolongation et suspension au même instant, préparées sur la même fiche : une seule passe", async () => {
    for (let round = 0; round < 6; round += 1) {
      const id = await createPro();
      const date = "2027-01-20";
      const extending = await fillExtension(id, date, "10");
      const suspending = await fillSuspension(id, date);
      const outcomes = await Promise.all([
        submitExtension(on(date), id, extending.sent),
        submitSuspension(on(date), id, suspending.sent),
      ]);
      const isExtended = outcomes[0].kind === "SAVED";
      expect(outcomes.map(({ kind }) => kind)).toEqual(
        isExtended ? ["SAVED", "SITUATION_CHANGED"] : ["SITUATION_CHANGED", "SAVED"],
      );
      expect(await count(id)).toEqual({
        entries: isExtended ? 1 : 0,
        suspensions: isExtended ? 0 : 1,
        actions: 1,
      });
    }
  });

  it("prolonger pendant une suspension à la main, posée depuis l'aperçu : refusé", async () => {
    const id = await createPro();
    const { sent } = await fillExtension(id, "2027-01-20", "10");
    await suspend(id, "2027-01-20");
    expect((await fillExtension(id, "2027-01-20", "10")).preview).toBeNull();
    expect(await submitExtension(on("2027-01-20"), id, sent)).toEqual({ kind: "SITUATION_CHANGED" });
    expect(await count(id)).toMatchObject({ entries: 0 });
  });
});

describe("les quatre actions", () => {
  type Submit = (dependencies: AdminActionDependencies, id: string) => Promise<ActionOutcome<unknown>>;
  /** Compte où l'action est possible le 15 février, et son envoi. */
  const actions: [string, (reason?: string) => Promise<{ id: string; submit: Submit }>][] = [
    [
      "prolonger",
      async (reason) => {
        const id = await createPro();
        const { sent } = await fillExtension(id, "2027-02-15", "10", reason);
        return { id, submit: (dependencies, target) => submitExtension(dependencies, target, sent) };
      },
    ],
    [
      "suspendre",
      async (reason) => {
        const id = await createPro();
        const { sent } = await fillSuspension(id, "2027-02-15", undefined, reason);
        return { id, submit: (dependencies, target) => submitSuspension(dependencies, target, sent) };
      },
    ],
    [
      "activer la visio",
      async (reason) => {
        const id = await createPro();
        await pay(id, "2027-01-20");
        const { sent } = await fillVideo(id, "2027-02-15", reason);
        return { id, submit: (dependencies, target) => submitVideoActivation(dependencies, target, sent) };
      },
    ],
    [
      "réactiver",
      async () => {
        const id = await createPro();
        await suspend(id, "2027-02-01");
        const { sent } = await fillReactivation(id, "2027-02-15");
        return { id, submit: (dependencies, target) => submitReactivation(dependencies, target, sent) };
      },
    ],
  ];

  it.each(actions)(
    "%s : deux envois simultanés, un seul effet et une seule ligne (CA6)",
    async (_, prepare) => {
      const { id, submit } = await prepare();
      const before = await count(id);
      const outcomes = await Promise.all([1, 2].map(() => submit(on("2027-02-15"), id)));
      expect(outcomes.some(({ kind }) => kind === "SAVED")).toBe(true);
      expect(outcomes.every(({ kind }) => kind === "SAVED" || kind === "UP_TO_DATE")).toBe(true);
      const after = await count(id);
      expect(after.actions).toBe(before.actions + 1);
      expect(after.entries + after.suspensions - before.entries - before.suspensions).toBeLessThanOrEqual(1);
    },
  );

  it.each(actions.slice(0, 3))("%s : motif vide ou trop long, dit à côté du champ", async (_, prepare) => {
    for (const [reason, text] of [
      [" \u00a0\u200b", ADMIN_TEXTS.reason.required],
      ["é".repeat(501), ADMIN_TEXTS.error.textTooLong(500)],
    ] as const) {
      const { id, submit } = await prepare(reason);
      const before = await count(id);
      expect(formOf(await submit(on("2027-02-15"), id))).toMatchObject({
        status: "INVALID",
        values: { reason },
        errors: { reason: text },
        preview: { shownEffect: expect.any(String) as string },
      });
      expect(await count(id)).toEqual(before);
    }
  });

  it.each(actions)("%s : compte en suppression ou inconnu, refusé", async (_, prepare) => {
    const { id, submit } = await prepare();
    await forProfessional(db, id).requestAccountDeletion(on("2027-02-15").now);
    const before = await count(id);
    expect(await submit(on("2027-02-15"), id)).toEqual({ kind: "SITUATION_CHANGED" });
    expect(await submit(on("2027-02-15"), randomUUID())).toEqual({ kind: "NOT_FOUND" });
    expect(await submit(on("2027-02-15"), "pas-un-identifiant")).toEqual({ kind: "NOT_FOUND" });
    expect(await count(id)).toEqual(before);
  });

  it.each(actions)("%s : panne, saisie gardée, motif absent du journal du serveur", async (_, prepare) => {
    const { id, submit } = await prepare("Motif très privé");
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const dependencies = on("2027-02-15");
    const fail = () => Promise.reject(new Error("panne"));
    const admin = {
      ...dependencies.admin,
      grantExtension: fail,
      suspend: fail,
      reactivate: fail,
      activateVideo: fail,
    };
    expect(formOf(await submit({ ...dependencies, admin }, id))).toMatchObject({ status: "FAILED" });
    expect(JSON.stringify(log.mock.calls)).not.toContain("privé");
    log.mockRestore();
  });
});

describe("e-mail « suspendu à la main » (CA2)", () => {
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
    opening: Opening = SUBSCRIPTION_OPEN,
  ): Parameters<typeof sendManualSuspensionEmail>[0] => ({
    db,
    admin: forAdmin(db),
    opening,
    contact: "contact@example.invalid",
    getSender: () => sender,
    clock: () => on("2027-01-20").now,
  });
  const noticesOf = (professionalId: string) =>
    db.subscriptionNotice.findMany({
      where: { professionalId },
      select: { kind: true, eventKey: true, status: true, attempts: true },
    });

  it("sans le motif, dans la langue du professionnel ; réservé par la suspension, une seule fois", async () => {
    for (const [locale, subject] of [
      ["fr", "Les nouvelles réservations sont arrêtées"],
      ["ar", "توقفت الحجوزات الجديدة"],
    ] as const) {
      const id = await createPro({ locale });
      const suspensionId = await suspend(id, "2027-01-20");
      const outbox = emailOutbox();
      await sendManualSuspensionEmail(emailDependencies(outbox), id, suspensionId);
      await sendManualSuspensionEmail(emailDependencies(outbox), id, suspensionId);
      expect(outbox.messages).toMatchObject([{ locale, subject }]);
      expect(outbox.messages[0]!.text).toContain("contact@example.invalid");
      expect(JSON.stringify(outbox.messages)).not.toContain("Litige privé");
      expect(await noticesOf(id)).toEqual([
        { kind: "SUSPENDED_MANUALLY", eventKey: suspensionId, status: "SENT", attempts: 1 },
      ]);
    }
  });

  it("avant l'ouverture aussi ; une seconde suspension a son propre e-mail", async () => {
    const id = await createPro();
    const outbox = emailOutbox();
    for (let round = 0; round < 2; round += 1) {
      const { targetId } = await forAdminUpToDate(db).suspend(on("2027-01-20", SUBSCRIPTION_NOT_OPEN), id, {
        reason: "Litige privé",
      });
      await sendManualSuspensionEmail(emailDependencies(outbox, SUBSCRIPTION_NOT_OPEN), id, targetId);
      await forAdminUpToDate(db).reactivate(on("2027-01-20", SUBSCRIPTION_NOT_OPEN), id);
      // Déjà réactivé : plus rien à annoncer.
      await sendManualSuspensionEmail(emailDependencies(outbox, SUBSCRIPTION_NOT_OPEN), id, targetId);
    }
    expect(outbox.messages).toHaveLength(2);
  });

  it("échec ou base en panne : le compte reste suspendu, l'échec se voit dans la fiche", async () => {
    const id = await createPro();
    const suspensionId = await suspend(id, "2027-01-20");
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const failing = emailDependencies(emailOutbox(new EmailSendError("UNAVAILABLE", "panne")));
    const broken = { ...forAdmin(db), findProfessional: () => Promise.reject(new Error("panne")) };
    await sendManualSuspensionEmail({ ...failing, admin: broken }, id, suspensionId);
    await sendManualSuspensionEmail(failing, id, suspensionId);
    log.mockRestore();
    const record = await recordOf(id, "2027-01-20");
    expect(record.unsentNotices).toMatchObject([
      { kind: "SUSPENDED_MANUALLY", outcome: "FAILED", attempts: 1 },
    ]);
    expect(record.status.state).toBe("SUSPENDED_MANUALLY");
  });

  it("déjà réactivé dans un autre onglet : aucun e-mail", async () => {
    const id = await createPro();
    const suspensionId = await suspend(id, "2027-01-20");
    await forAdminUpToDate(db).reactivate(on("2027-01-20"), id);
    const outbox = emailOutbox();
    await sendManualSuspensionEmail(emailDependencies(outbox), id, suspensionId);
    expect(outbox.messages).toEqual([]);
    expect(await noticesOf(id)).toEqual([]);
  });
});
