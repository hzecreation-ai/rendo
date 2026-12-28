import { describe, expect, it } from "vitest";
import {
  type PastSubscriptionNotice,
  getDueSubscriptionNotice,
  getSubscriptionDayStart,
  isSubscriptionNoticeTime,
} from "./subscription-notice";
import { type SubscriptionFacts, getSubscriptionStatus } from "./subscription-status";
import { at, day, extension, facts, iso, payment, voided } from "./test-facts";

// Ticket 059-h : e-mail du jour (ADR 010, partie 6). Compte d'exemple : échéance le 4 février 2027.

function due(now: Date, overrides: Partial<SubscriptionFacts> = {}, notices: PastSubscriptionNotice[] = []) {
  const all = facts(overrides);
  return getDueSubscriptionNotice(
    {
      status: getSubscriptionStatus(all, now),
      startsOn: all.startsOn ?? day("2026-12-01"),
      profileCreatedAt: all.profileCreatedAt,
      notices,
    },
    now,
  );
}

const past = (
  kind: string,
  eventKey: string,
  status: PastSubscriptionNotice["status"],
  attempts: number,
  lastAttemptAt: Date | null,
): PastSubscriptionNotice => ({ kind, eventKey, status, attempts, lastAttemptAt });

/** Passage à 9 h chaque jour, tout envoi réussi : « jour genre clé » de chaque e-mail. */
function follow(from: string, to: string, factsOn: (isoDay: string) => Partial<SubscriptionFacts>): string[] {
  const notices: PastSubscriptionNotice[] = [];
  const sent: string[] = [];
  for (let current = day(from); current <= day(to); current += 86_400_000) {
    const isoDay = iso(current)!;
    const now = at(isoDay, "09:00");
    const notice = due(now, factsOn(isoDay), notices);
    if (notice === null) continue;
    notices.push(past(notice.kind, notice.eventKey, "SENT", 1, now));
    sent.push(`${isoDay} ${notice.kind} ${notice.eventKey}`);
  }
  return sent;
}

describe("e-mail du jour", () => {
  it("de l'inscription à la suspension : 28 janvier, 3, 5 et 12 février, et rien d'autre", () => {
    expect(follow("2027-01-05", "2027-06-30", () => ({}))).toEqual([
      "2027-01-28 REMINDER_7 2027-02-04",
      "2027-02-03 REMINDER_1 2027-02-04",
      "2027-02-05 GRACE 2027-02-04",
      "2027-02-12 SUSPENDED_UNPAID 2027-02-04",
    ]);
  });

  it.each([
    ["2027-01-27", null],
    ["2027-01-28", "REMINDER_7"],
    ["2027-02-02", "REMINDER_7"],
    ["2027-02-03", "REMINDER_1"],
    ["2027-02-04", "REMINDER_1"],
    ["2027-02-05", "GRACE"],
    ["2027-02-11", "GRACE"],
    ["2027-02-12", "SUSPENDED_UNPAID"],
  ])("première occasion le %s : %s", (isoDay, kind) => {
    expect(due(at(isoDay, "00:00"))?.kind ?? null).toBe(kind);
    expect(due(at(isoDay, "23:59"))?.kind ?? null).toBe(kind);
  });

  it("compte payé : mêmes jours, sur la nouvelle échéance", () => {
    const entries = [payment(1, 1, "2027-01-20")];
    expect(follow("2027-01-20", "2027-03-31", () => ({ entries }))).toEqual([
      "2027-02-25 REMINDER_7 2027-03-04",
      "2027-03-03 REMINDER_1 2027-03-04",
      "2027-03-05 GRACE 2027-03-04",
      "2027-03-12 SUSPENDED_UNPAID 2027-03-04",
    ]);
  });

  it("tâche arrêtée 10 jours : à la reprise, un seul e-mail, celui du jour", () => {
    expect(follow("2027-02-06", "2027-02-11", () => ({}))).toEqual(["2027-02-06 GRACE 2027-02-04"]);
  });

  it("prolongation après une relance : nouvelle échéance, nouvelle relance", () => {
    const entries = [extension(1, 10, "2027-01-30")];
    const sent = follow("2027-01-28", "2027-02-13", (isoDay) => (isoDay < "2027-01-30" ? {} : { entries }));
    expect(sent).toEqual([
      "2027-01-28 REMINDER_7 2027-02-04",
      "2027-02-07 REMINDER_7 2027-02-14",
      "2027-02-13 REMINDER_1 2027-02-14",
    ]);
  });

  it("paiement noté puis annulé : la relance déjà partie ne repart pas", () => {
    const entry = payment(1, 1, "2027-01-29");
    const sent = follow("2027-01-28", "2027-02-02", (isoDay) =>
      isoDay < "2027-01-29" ? {} : { entries: [isoDay < "2027-01-31" ? entry : voided(entry, "2027-01-31")] },
    );
    expect(sent).toEqual(["2027-01-28 REMINDER_7 2027-02-04"]);
  });

  it("suspension à la main : rien ; réactivé, l'e-mail du jour", () => {
    const sent = follow("2027-01-20", "2027-02-20", (isoDay) => ({
      isManuallySuspended: isoDay < "2027-02-08",
    }));
    expect(sent).toEqual(["2027-02-08 GRACE 2027-02-04", "2027-02-12 SUSPENDED_UNPAID 2027-02-04"]);
  });

  it("rien pour un compte en suppression, ni avant l'ouverture", () => {
    expect(follow("2027-01-05", "2027-03-01", () => ({ isDeletionRequested: true }))).toEqual([]);
    expect(follow("2027-01-05", "2027-03-01", () => ({ startsOn: null }))).toEqual([]);
    expect(follow("2027-01-05", "2027-03-01", () => ({ startsOn: day("2027-03-02") }))).toEqual([]);
  });
});

describe("abonnement ouvert", () => {
  const startsOn = day("2027-03-01"); // Échéance de l'essai : 31 mars 2027.

  it("compte plus ancien que l'ouverture : une fois, le premier jour, puis les relances", () => {
    expect(follow("2027-02-20", "2027-03-25", () => ({ startsOn }))).toEqual([
      "2027-03-01 OPENED 2027-03-01",
      "2027-03-24 REMINDER_7 2027-03-31",
    ]);
  });

  it("dernière occasion : la veille de la première relance", () => {
    expect(due(at("2027-03-23"), { startsOn })?.kind).toBe("OPENED");
    expect(due(at("2027-03-24"), { startsOn })?.kind).toBe("REMINDER_7");
  });

  it("compte créé le jour de l'ouverture ou après : jamais", () => {
    expect(due(at("2027-03-01"), { startsOn, profileCreatedAt: at("2027-02-28", "23:59") })?.kind).toBe(
      "OPENED",
    );
    expect(due(at("2027-03-01"), { startsOn, profileCreatedAt: at("2027-03-01", "00:00") })).toBeNull();
    expect(due(at("2027-03-10"), { startsOn, profileCreatedAt: at("2027-03-05") })).toBeNull();
  });

  it("compte déjà payé : jamais, l'e-mail parle de 30 jours gratuits", () => {
    expect(due(at("2027-03-10"), { startsOn, entries: [payment(1, 12, "2027-03-02")] })).toBeNull();
  });
});

describe("un seul par jour, trois essais espacés", () => {
  const key = "2027-02-04";
  const isDueAt = (now: Date, ...notice: Parameters<typeof past>) => due(now, {}, [past(...notice)]) !== null;

  it("échéance changée dans la journée : pas de second e-mail lié aux dates avant le lendemain", () => {
    const entries = [extension(1, 1, "2027-02-03")];
    for (const status of ["SENT", "PLANNED"] as const) {
      const notices = [past("REMINDER_1", key, status, 1, at("2027-02-03", "09:00"))];
      expect(due(at("2027-02-04", "00:00"), { entries }, notices)?.kind).toBe("REMINDER_1");
      const sameDay = [past("REMINDER_7", "2027-02-10", status, 1, at("2027-02-03", "09:00"))];
      expect(due(at("2027-02-03", "15:00"), {}, sameDay)).toBeNull();
    }
  });

  it("un e-mail du site, ou un échec d'un autre e-mail, n'empêche rien", () => {
    const now = at("2027-02-03", "15:00");
    expect(due(now, {}, [past("PAYMENT_RECEIVED", "id", "SENT", 1, now)])?.kind).toBe("REMINDER_1");
    expect(due(now, {}, [past("REMINDER_7", key, "FAILED", 1, now)])?.kind).toBe("REMINDER_1");
  });

  it("deuxième essai deux heures après le premier", () => {
    const first = at("2027-01-28", "09:00");
    expect(isDueAt(at("2027-01-28", "10:59"), "REMINDER_7", key, "FAILED", 1, first)).toBe(false);
    expect(isDueAt(at("2027-01-28", "11:00"), "REMINDER_7", key, "FAILED", 1, first)).toBe(true);
  });

  it("troisième essai le lendemain, puis plus aucun", () => {
    const second = at("2027-01-28", "11:00");
    expect(isDueAt(at("2027-01-28", "23:59"), "REMINDER_7", key, "FAILED", 2, second)).toBe(false);
    expect(isDueAt(at("2027-01-29", "09:00"), "REMINDER_7", key, "FAILED", 2, second)).toBe(true);
    expect(isDueAt(at("2027-02-01", "09:00"), "REMINDER_7", key, "FAILED", 3, second)).toBe(false);
  });

  it("« 1 jour avant », raté deux fois la veille : le troisième essai part encore le jour de l'échéance", () => {
    const second = at("2027-02-03", "11:00");
    expect(isDueAt(at("2027-02-04", "09:00"), "REMINDER_1", key, "FAILED", 2, second)).toBe(true);
  });

  it("envoi interrompu : repris entre 2 et 11 heures, y compris au troisième essai ; jamais après", () => {
    const interrupted = at("2027-01-28", "09:00");
    for (const attempts of [1, 2]) {
      const isDue = (time: string) =>
        isDueAt(at("2027-01-28", time), "REMINDER_7", key, "PLANNED", attempts, interrupted);
      expect(["10:59", "11:00", "20:00", "20:01"].map(isDue)).toEqual([false, true, true, false]);
    }
    expect(isDueAt(at("2027-01-29"), "REMINDER_7", key, "PLANNED", 1, null)).toBe(false);
  });
});

describe("heure d'envoi", () => {
  it("de 9 h à minuit, heure du Maroc, été comme hiver (GMT)", () => {
    for (const isoDay of ["2027-01-28", "2027-07-28"]) {
      const answers = ["00:00", "08:59", "09:00", "23:59"].map((time) =>
        isSubscriptionNoticeTime(at(isoDay, time)),
      );
      expect(answers).toEqual([false, false, true, true]);
      expect(getSubscriptionDayStart(at(isoDay, "23:59"))).toEqual(at(isoDay, "00:00"));
    }
  });
});
