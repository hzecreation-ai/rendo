import { describe, expect, it, vi } from "vitest";
import type { EmailSender } from "./email-sender";
import { FakeEmailSender } from "./fake-email-sender";
import {
  type SubscriptionEmailTracking,
  type SubscriptionNoticeClaim,
  sendSubscriptionEmail,
} from "./send-subscription-email";

// Ticket 059-d, CA6 et CA7 : réserver, envoyer, marquer, sans base ni réseau. L'enchaînement avec la vraie réservation
// est testé dans `apps/jobs/src/subscription-email.int.test.ts`.
const NOTICE_ID = "0b8f1c2e-1111-4222-8333-944455556666";
const message = {
  to: "nadia.tazi@example.com",
  locale: "fr" as const,
  subject: "Objet",
  text: "Bonjour,\n[prix]\n[consignes de paiement]",
};

function setup(options: { claim?: SubscriptionNoticeClaim; sender?: EmailSender } = {}) {
  const steps: string[] = [];
  const lines: string[] = [];
  const sender = options.sender ?? new FakeEmailSender({ log: () => steps.push("envoyer") });
  const tracking = {
    reserve: vi.fn<SubscriptionEmailTracking["reserve"]>(async () => {
      steps.push("réserver");
      return options.claim ?? { isReserved: true, noticeId: NOTICE_ID, attempt: 2 };
    }),
    mark: vi.fn<SubscriptionEmailTracking["mark"]>(async (_claim, status) => {
      steps.push(`marquer ${status}`);
    }),
  };
  const run = (overrides: { to?: string; isAddressProven?: boolean } = {}) =>
    sendSubscriptionEmail({
      sender,
      message: { ...message, to: overrides.to ?? message.to },
      isAddressProven: overrides.isAddressProven ?? true,
      tracking,
      log: (line) => lines.push(line),
    });
  return { steps, lines, sender, tracking, run };
}

describe("envoi d'un e-mail d'abonnement", () => {
  it("réserve, envoie avec l'identifiant réservé comme clé, puis marque « envoyé »", async () => {
    const sender = new FakeEmailSender({ log: () => {} });
    const { tracking, run } = setup({ sender });
    expect(await run()).toEqual({ status: "SENT", isRecorded: true });
    expect(sender.sentMessages).toEqual([{ ...message, idempotencyKey: NOTICE_ID }]);
    expect(tracking.mark.mock.calls).toEqual([[{ noticeId: NOTICE_ID, attempt: 2 }, "SENT"]]);
  });

  it("dans cet ordre", async () => {
    const { steps, run } = setup();
    await run();
    expect(steps).toEqual(["réserver", "envoyer", "marquer SENT"]);
  });

  it("réservation refusée : ni envoi ni marque, la raison est rendue", async () => {
    const { steps, run } = setup({ claim: { isReserved: false, reason: "ALREADY_SENT" } });
    expect(await run()).toEqual({ status: "SKIPPED", reason: "ALREADY_SENT" });
    expect(steps).toEqual(["réserver"]);
  });

  it("échec du service : marqué et rendu avec sa cause, jamais levé", async () => {
    const { steps, run } = setup({ sender: new FakeEmailSender({ shouldFail: true }) });
    expect(await run()).toEqual({ status: "FAILED", cause: "UNAVAILABLE", isRecorded: true });
    expect(steps).toEqual(["réserver", "marquer FAILED"]);
  });

  it("erreur inattendue du service : traitée comme un service indisponible", async () => {
    const { run } = setup({ sender: { send: () => Promise.reject(new TypeError("imprévu")) } });
    expect(await run()).toEqual({ status: "FAILED", cause: "UNAVAILABLE", isRecorded: true });
  });

  it.each([
    ["non prouvée", { isAddressProven: false }, "UNPROVEN_ADDRESS", "n••••@example.com"],
    ["en .invalid", { to: "u-1234@rendo.invalid" }, "UNDELIVERABLE_ADDRESS", "u••••@rendo.invalid"],
  ])("adresse %s : échec marqué, aucun appel au service", async (_label, overrides, cause, masked) => {
    const send = vi.fn<EmailSender["send"]>();
    const { steps, lines, run } = setup({ sender: { send } });
    expect(await run(overrides)).toEqual({ status: "FAILED", cause, isRecorded: true });
    expect(send).not.toHaveBeenCalled();
    expect(steps).toEqual(["réserver", "marquer FAILED"]);
    expect(lines).toEqual([`[e-mail d'abonnement] ${masked} : rien n'est envoyé, ${cause}`]);
  });

  it("base injoignable à la réservation : rien ne part, rien n'est levé", async () => {
    const { steps, tracking, run } = setup();
    tracking.reserve.mockRejectedValue(new Error("base coupée, nadia.tazi@example.com"));
    expect(await run()).toEqual({ status: "FAILED", cause: "NOT_RESERVED", isRecorded: false });
    expect(steps).toEqual([]);
  });

  it("base injoignable après l'envoi : l'e-mail est parti, l'appelant apprend que ce n'est pas noté", async () => {
    const { tracking, run } = setup();
    tracking.mark.mockRejectedValue(new Error("base coupée"));
    expect(await run()).toEqual({ status: "SENT", isRecorded: false });
  });

  it("CA7 : ni adresse complète, ni contenu, ni erreur d'origine dans le journal", async () => {
    const { lines, tracking, run } = setup();
    tracking.mark.mockRejectedValue(new Error("base coupée, nadia.tazi@example.com"));
    await run();
    tracking.reserve.mockRejectedValue(new Error("base coupée, nadia.tazi@example.com"));
    await run();
    expect(lines).toEqual([
      "[e-mail d'abonnement] n••••@example.com : résultat SENT non enregistré",
      "[e-mail d'abonnement] n••••@example.com : réservation impossible, rien n'est envoyé",
    ]);
  });
});
