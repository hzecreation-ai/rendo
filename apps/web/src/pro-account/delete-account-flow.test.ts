import { type SubscriptionEntry, type SubscriptionFacts, getSubscriptionStatus } from "@rdv/domain";
import { describe, expect, it } from "vitest";
import {
  ACCOUNT_DELETED_PATH,
  type DeleteAccountServices,
  areClientsNotified,
  deleteConfirmLines,
  isDeleteAccountConfirmRequested,
  pathAfterAccountDeletion,
  runAccountDeletion,
} from "./delete-account-flow";

const NOW = new Date("2026-12-18T23:30:00Z");
const inMinutes = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);

describe("encadré « Supprimer votre compte ? » (ticket 036, maquette P11 CA 8)", () => {
  it("aucun rendez-vous à venir : noUpcoming, pas de ligne de messages", () => {
    expect(
      deleteConfirmLines({ upcomingCount: 0, nextUpcomingStartsAt: null, clientCount: 0 }, NOW, true, null),
    ).toEqual([{ key: "noUpcoming" }, { key: "erase", n: 0 }, { key: "final" }]);
  });

  it("rendez-vous à venir, WhatsApp branché : upcoming puis message", () => {
    expect(
      deleteConfirmLines(
        { upcomingCount: 3, nextUpcomingStartsAt: inMinutes(180), clientCount: 12 },
        NOW,
        true,
        null,
      ),
    ).toEqual([{ key: "upcoming", n: 3 }, { key: "message" }, { key: "erase", n: 12 }, { key: "final" }]);
  });

  it("WhatsApp pas branché : noMessage au lieu de message (S-046)", () => {
    expect(
      deleteConfirmLines(
        { upcomingCount: 1, nextUpcomingStartsAt: inMinutes(180), clientCount: 1 },
        NOW,
        false,
        null,
      ),
    ).toEqual([{ key: "upcoming", n: 1 }, { key: "noMessage" }, { key: "erase", n: 1 }, { key: "final" }]);
  });

  it("un rendez-vous dans 5 minutes (même après minuit) : ligne soon avec son heure, juste après upcoming", () => {
    expect(
      deleteConfirmLines(
        { upcomingCount: 50, nextUpcomingStartsAt: inMinutes(5), clientCount: 50 },
        NOW,
        true,
        null,
      ),
    ).toEqual([
      { key: "upcoming", n: 50 },
      { key: "soon", n: 50, startsAt: inMinutes(5) },
      { key: "message" },
      { key: "erase", n: 50 },
      { key: "final" },
    ]);
    expect(
      deleteConfirmLines(
        { upcomingCount: 2, nextUpcomingStartsAt: inMinutes(59), clientCount: 2 },
        NOW,
        true,
        null,
      )[1],
    ).toEqual({ key: "soon", n: 2, startsAt: inMinutes(59) });
  });
});

describe("ligne de l'abonnement (ticket 059-o, CA2)", () => {
  const SUMMARY = { upcomingCount: 0, nextUpcomingStartsAt: null, clientCount: 0 };
  const dueOn = Date.parse("2028-02-04");
  const DUE_DAY_END = new Date("2028-02-04T23:59:59Z");
  const DAY_AFTER = new Date("2028-02-05T00:00:00Z");

  it("actif : son échéance, juste avant « définitive »", () => {
    expect(deleteConfirmLines(SUMMARY, NOW, true, { state: "ACTIVE", dueOn, hasValidPayment: true })).toEqual(
      [{ key: "noUpcoming" }, { key: "erase", n: 0 }, { key: "subscription", dueOn }, { key: "final" }],
    );
  });

  it.each(["NOT_OPEN", "TRIAL", "GRACE", "SUSPENDED_UNPAID", "DELETING"] as const)(
    "%s : les mêmes lignes que sans abonnement",
    (state) => {
      expect(deleteConfirmLines(SUMMARY, NOW, true, { state, dueOn, hasValidPayment: true })).toEqual(
        deleteConfirmLines(SUMMARY, NOW, true, null),
      );
    },
  );

  // États calculés par le domaine, à partir du registre : compte créé le 5 janvier 2027, essai jusqu'au 4 février 2027,
  // puis un an payé pendant l'essai, donc jusqu'au 4 février 2028.
  const PAYMENT: SubscriptionEntry = {
    id: "entry-1",
    number: 1,
    kind: "PAYMENT",
    plan: "WITHOUT_VIDEO",
    months: 12,
    receivedOn: Date.parse("2027-01-10"),
    recordedAt: new Date("2027-01-10T12:00:00Z"),
    voidedAt: null,
  };
  const DURING_TRIAL = new Date("2027-01-20T12:00:00Z");
  const PAID_TIME = new Date("2027-06-01T12:00:00Z");

  function announcedDueOn(facts: Partial<SubscriptionFacts>, now: Date) {
    const status = getSubscriptionStatus(
      {
        profileCreatedAt: new Date("2027-01-05T12:00:00Z"),
        startsOn: Date.parse("2026-12-01"),
        entries: [PAYMENT],
        isManuallySuspended: true,
        isDeletionRequested: false,
        ...facts,
      },
      now,
    );
    const line = deleteConfirmLines(SUMMARY, now, true, status).find(({ key }) => key === "subscription");
    return { state: status.state, plan: status.plan, line };
  }

  it.each([
    { name: "payé, avant l'échéance", now: PAID_TIME },
    { name: "le jour de l'échéance, jusqu'à minuit", now: DUE_DAY_END },
  ])("suspendu à la main, $name : l'échéance est annoncée", ({ now }) => {
    expect(announcedDueOn({}, now)).toMatchObject({
      state: "SUSPENDED_MANUALLY",
      line: { key: "subscription", dueOn },
    });
  });

  it.each([
    { name: "le lendemain de l'échéance", now: DAY_AFTER, facts: {} },
    { name: "sans paiement, pendant l'essai", now: DURING_TRIAL, facts: { entries: [] } },
    {
      name: "paiement annulé, pendant l'essai",
      now: DURING_TRIAL,
      facts: { entries: [{ ...PAYMENT, voidedAt: new Date("2027-01-11T12:00:00Z") }] },
    },
    { name: "abonnement pas ouvert (aucune échéance)", now: PAID_TIME, facts: { startsOn: null } },
  ])("suspendu à la main, $name : aucune ligne", ({ now, facts }) => {
    const { state, line } = announcedDueOn(facts, now);
    expect(state).toBe("SUSPENDED_MANUALLY");
    expect(line).toBeUndefined();
  });

  it("essai déjà payé : actif sans formule du jour, l'échéance est annoncée", () => {
    expect(announcedDueOn({ isManuallySuspended: false }, DURING_TRIAL)).toEqual({
      state: "ACTIVE",
      plan: null,
      line: { key: "subscription", dueOn },
    });
  });
});

describe("adresses (ticket 036)", () => {
  it("?supprimer ouvre l'encadré sans JavaScript", () => {
    expect(isDeleteAccountConfirmRequested({ supprimer: "" })).toBe(true);
    expect(isDeleteAccountConfirmRequested({})).toBe(false);
  });

  it("page d'après : la phrase sur les clients seulement si annoncée", () => {
    expect(pathAfterAccountDeletion(true)).toBe(`${ACCOUNT_DELETED_PATH}?messages=1`);
    expect(pathAfterAccountDeletion(false)).toBe(ACCOUNT_DELETED_PATH);
    expect(areClientsNotified({ messages: "1" })).toBe(true);
    expect(areClientsNotified({ messages: "oui" })).toBe(false);
    expect(areClientsNotified({})).toBe(false);
  });
});

describe("« Oui, supprimer mon compte » (maquette P11, CA 9)", () => {
  function services(overrides: Partial<DeleteAccountServices> = {}) {
    const calls: string[] = [];
    const logs: [string, Record<string, string>][] = [];
    const value: DeleteAccountServices = {
      requestDeletion: async () => {
        calls.push("demande");
        return { plannedMessageCount: 2 };
      },
      isAccountGone: () => false,
      clearSessionCookies: async () => {
        calls.push("cookies");
      },
      logError: (message, details) => logs.push([message, details]),
      ...overrides,
    };
    return { value, calls, logs };
  }

  it("réussite : cookies effacés, page d'après avec la phrase sur les clients si WhatsApp est branché", async () => {
    const { value, calls } = services();
    expect(await runAccountDeletion(value, true)).toEqual({
      kind: "deleted",
      path: `${ACCOUNT_DELETED_PATH}?messages=1`,
    });
    expect(calls).toEqual(["demande", "cookies"]);
    expect(await runAccountDeletion(value, false)).toEqual({ kind: "deleted", path: ACCOUNT_DELETED_PATH });
  });

  it("aucun message planifié (pas de rendez-vous, ou second envoi) : pas de phrase sur les clients", async () => {
    const { value } = services({ requestDeletion: async () => ({ plannedMessageCount: 0 }) });
    expect(await runAccountDeletion(value, true)).toEqual({ kind: "deleted", path: ACCOUNT_DELETED_PATH });
  });

  it("échec : rien n'est annulé, erreur affichée, journal sans donnée personnelle", async () => {
    const { value, calls, logs } = services({
      requestDeletion: async () => {
        throw Object.assign(new Error("pro@example.com"), { name: "PrismaClientKnownRequestError" });
      },
    });
    expect(await runAccountDeletion(value, true)).toEqual({ kind: "failed" });
    expect(calls).toEqual([]);
    expect(logs).toEqual([
      ["P11 : suppression du compte impossible", { error: "PrismaClientKnownRequestError" }],
    ]);
  });

  it("compte déjà effacé : même suite qu'une réussite, sans phrase sur les clients", async () => {
    const { value, calls } = services({
      requestDeletion: async () => {
        throw new Error("introuvable");
      },
      isAccountGone: () => true,
    });
    expect(await runAccountDeletion(value, true)).toEqual({ kind: "deleted", path: ACCOUNT_DELETED_PATH });
    expect(calls).toEqual(["cookies"]);
  });
});
