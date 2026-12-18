import { describe, expect, it } from "vitest";
import { formatAgendaDay } from "../agenda/agenda-appointments";
import {
  type ClientActivity,
  clientLineMomentOf,
  formatClientDay,
  getMonthPeriods,
  isCancelledOnlyClient,
  isUpcomingAppointment,
  matchesClientSearch,
  normalizeSearchText,
  parseClientSearch,
  readShownCount,
  relativeDayOf,
  sortClientActivities,
} from "./client-list";

const CASABLANCA = "Africa/Casablanca";

function activity(overrides: Partial<ClientActivity> & { id: string }): ClientActivity {
  return {
    displayName: "Client",
    phoneE164: "+212612345678",
    activeCount: 1,
    cancelledCount: 0,
    nextStartsAt: null,
    lastStartedAt: null,
    lastCancelledStartsAt: null,
    lastPastCancelledStartsAt: null,
    ...overrides,
  };
}

describe("getMonthPeriods (mois civils à l'heure du Maroc)", () => {
  it("donne le mois en cours et le mois dernier, de minuit local à minuit local", () => {
    const periods = getMonthPeriods(new Date("2026-12-15T14:05:00Z"), CASABLANCA);
    expect(periods.thisMonth.from.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(periods.thisMonth.to.toISOString()).toBe("2027-01-01T00:00:00.000Z");
    expect(periods.lastMonth.from.toISOString()).toBe("2026-11-01T00:00:00.000Z");
    expect(periods.lastMonth.to.toISOString()).toBe("2026-12-01T00:00:00.000Z");
  });

  it("en janvier, le mois dernier est décembre de l'année d'avant", () => {
    const periods = getMonthPeriods(new Date("2027-01-01T00:30:00Z"), CASABLANCA);
    expect(periods.lastMonth.from.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(periods.thisMonth.from.toISOString()).toBe("2027-01-01T00:00:00.000Z");
  });

  it("suit le fuseau du professionnel (Paris en heure d'hiver : minuit local = 23 h UTC la veille)", () => {
    const periods = getMonthPeriods(new Date("2026-12-31T23:30:00Z"), "Europe/Paris");
    expect(periods.thisMonth.from.toISOString()).toBe("2026-12-31T23:00:00.000Z");
    expect(periods.lastMonth.from.toISOString()).toBe("2026-11-30T23:00:00.000Z");
  });
});

describe("ligne d'un client (Prochain, Dernier, que des annulés)", () => {
  const next = new Date("2026-12-16T16:00:00Z");
  const last = new Date("2026-12-01T09:00:00Z");
  const cancelled = new Date("2026-12-10T09:00:00Z");

  it("« Prochain » d'abord, s'il y a un rendez-vous non annulé à venir", () => {
    expect(clientLineMomentOf(activity({ id: "a", nextStartsAt: next, lastStartedAt: last }))).toEqual({
      kind: "next",
      at: next,
    });
  });

  it("sinon « Dernier » non annulé déjà commencé, même si un annulé est plus récent", () => {
    expect(
      clientLineMomentOf(activity({ id: "a", lastStartedAt: last, lastCancelledStartsAt: cancelled })),
    ).toEqual({ kind: "last", at: last });
  });

  it("à défaut, le dernier annulé déjà commencé, avec l'étiquette « annulé »", () => {
    const client = activity({
      id: "a",
      activeCount: 0,
      cancelledCount: 1,
      lastCancelledStartsAt: cancelled,
      lastPastCancelledStartsAt: cancelled,
    });
    expect(clientLineMomentOf(client)).toEqual({ kind: "last", at: cancelled });
    expect(isCancelledOnlyClient(client)).toBe(true);
  });

  // Ticket 047 (S-057 précisée) : « Dernier » ne montre jamais une date à venir.
  it("que des annulés à venir : pas de « Dernier », l'étiquette « annulé » seule", () => {
    const client = activity({
      id: "a",
      activeCount: 0,
      cancelledCount: 1,
      lastCancelledStartsAt: new Date("2026-12-20T09:00:00Z"),
    });
    expect(clientLineMomentOf(client)).toBeNull();
    expect(isCancelledOnlyClient(client)).toBe(true);
  });

  it("un annulé à venir et un annulé passé : « Dernier » montre le passé", () => {
    const client = activity({
      id: "a",
      activeCount: 0,
      cancelledCount: 2,
      lastCancelledStartsAt: new Date("2026-12-20T09:00:00Z"),
      lastPastCancelledStartsAt: cancelled,
    });
    expect(clientLineMomentOf(client)).toEqual({ kind: "last", at: cancelled });
  });

  it("un annulé aujourd'hui, plus tard que maintenant : pas de « Dernier » (ni « aujourd'hui à … »)", () => {
    // Maintenant : 15 décembre, 14 h 05 ; l'annulé commence à 17 h le même jour, pas encore commencé.
    const client = activity({
      id: "a",
      activeCount: 0,
      cancelledCount: 1,
      lastCancelledStartsAt: new Date("2026-12-15T17:00:00Z"),
    });
    expect(clientLineMomentOf(client)).toBeNull();
  });

  it("rien pour un client sans rendez-vous ; pas d'étiquette « annulé » non plus", () => {
    const client = activity({ id: "a", activeCount: 0 });
    expect(clientLineMomentOf(client)).toBeNull();
    expect(isCancelledOnlyClient(client)).toBe(false);
  });
});

describe("sortClientActivities (CA5 : ordre stable)", () => {
  const at = (iso: string) => new Date(iso);
  const clients = [
    activity({ id: "6", displayName: "Sans rendez-vous", activeCount: 0 }),
    activity({ id: "1", displayName: "Dernier ancien", lastStartedAt: at("2026-11-01T09:00:00Z") }),
    activity({ id: "2", displayName: "Prochain lointain", nextStartsAt: at("2027-01-04T17:00:00Z") }),
    activity({ id: "3", displayName: "Dernier récent", lastStartedAt: at("2026-12-15T09:00:00Z") }),
    activity({ id: "4", displayName: "Prochain proche", nextStartsAt: at("2026-12-16T16:00:00Z") }),
    activity({
      id: "5",
      displayName: "Que des annulés",
      activeCount: 0,
      cancelledCount: 1,
      lastCancelledStartsAt: at("2026-12-02T09:00:00Z"),
      lastPastCancelledStartsAt: at("2026-12-02T09:00:00Z"),
    }),
  ];

  it("à venir d'abord (le plus proche), puis les autres (le plus récent), puis ceux sans rendez-vous", () => {
    expect(sortClientActivities(clients).map((client) => client.displayName)).toEqual([
      "Prochain proche",
      "Prochain lointain",
      "Dernier récent",
      "Que des annulés",
      "Dernier ancien",
      "Sans rendez-vous",
    ]);
  });

  it("à date égale : nom, puis identifiant ; le même ordre quel que soit l'ordre reçu", () => {
    const same = at("2026-12-20T10:00:00Z");
    const tied = [
      activity({ id: "b", displayName: "Zineb", nextStartsAt: same }),
      activity({ id: "c", displayName: "Amine", nextStartsAt: same }),
      activity({ id: "a", displayName: "Amine", nextStartsAt: same }),
    ];
    const expected = ["a", "c", "b"];
    expect(sortClientActivities(tied).map((client) => client.id)).toEqual(expected);
    expect(sortClientActivities([...tied].reverse()).map((client) => client.id)).toEqual(expected);
  });

  it("ticket 047 : un client qui n'a que des annulés à venir reste classé d'après le début de son dernier annulé", () => {
    const sorted = sortClientActivities([
      activity({ id: "p", displayName: "Passé", lastStartedAt: at("2026-12-10T09:00:00Z") }),
      activity({
        id: "f",
        displayName: "Annulé à venir",
        activeCount: 0,
        cancelledCount: 1,
        lastCancelledStartsAt: at("2026-12-20T09:00:00Z"),
      }),
      activity({ id: "n", displayName: "Prochain", nextStartsAt: at("2026-12-16T09:00:00Z") }),
      activity({ id: "z", displayName: "Sans rendez-vous", activeCount: 0 }),
    ]);
    expect(sorted.map((client) => client.displayName)).toEqual([
      "Prochain",
      "Annulé à venir",
      "Passé",
      "Sans rendez-vous",
    ]);
  });

  it("ne modifie pas la liste reçue", () => {
    const copy = [...clients];
    sortClientActivities(clients);
    expect(clients).toEqual(copy);
  });
});

describe("recherche d'un client (CA6 de la maquette)", () => {
  const chraibi = { displayName: "Imane Chraïbi", phoneE164: "+212612345678" };
  const arabic = { displayName: "عبد الرحمن الصقلي", phoneE164: "+212600000301" };
  const hamza = { displayName: "أمينة", phoneE164: "+212600000302" };

  it("sans tenir compte des majuscules ni des accents", () => {
    expect(matchesClientSearch(chraibi, parseClientSearch("chraibi"))).toBe(true);
    expect(matchesClientSearch(chraibi, parseClientSearch("  IMANE  "))).toBe(true);
    expect(matchesClientSearch(chraibi, parseClientSearch("karim"))).toBe(false);
  });

  it("en lettres arabes, sans tenir compte de la hamza ni des voyelles brèves", () => {
    expect(matchesClientSearch(arabic, parseClientSearch("الرحمن"))).toBe(true);
    expect(matchesClientSearch(hamza, parseClientSearch("امينة"))).toBe(true);
    expect(matchesClientSearch(hamza, parseClientSearch("أَمينه"))).toBe(true);
  });

  it("par les chiffres du numéro, avec ou sans espaces, en chiffres arabes orientaux, ou à la marocaine", () => {
    expect(matchesClientSearch(chraibi, parseClientSearch("612345"))).toBe(true);
    expect(matchesClientSearch(chraibi, parseClientSearch("+212 6 12 34"))).toBe(true);
    expect(matchesClientSearch(chraibi, parseClientSearch("٦١٢٣٤٥"))).toBe(true);
    expect(matchesClientSearch(chraibi, parseClientSearch("06 12 34 56 78"))).toBe(true);
    expect(matchesClientSearch(chraibi, parseClientSearch("699"))).toBe(false);
  });

  it("des chiffres ne cherchent pas dans le nom, des lettres pas dans le numéro", () => {
    expect(parseClientSearch("612").digits).toBe("612");
    expect(parseClientSearch("Imane 6").digits).toBeNull();
  });

  it("une recherche vide garde tout le monde ; une valeur qui n'est pas un texte vaut une recherche vide", () => {
    expect(matchesClientSearch(chraibi, parseClientSearch(""))).toBe(true);
    expect(matchesClientSearch(chraibi, parseClientSearch(undefined))).toBe(true);
    expect(parseClientSearch(["a", "b"]).text).toBe("");
  });

  it("normalise le texte (minuscules, sans accents, espaces réduites)", () => {
    expect(normalizeSearchText("  Léa   MARTIN ")).toBe("lea martin");
  });
});

describe("readShownCount (« Voir plus »)", () => {
  it("une page par défaut, puis des pages entières", () => {
    expect(readShownCount(undefined, 50)).toBe(50);
    expect(readShownCount("100", 50)).toBe(100);
    expect(readShownCount("51", 50)).toBe(100);
    expect(readShownCount(["150"], 50)).toBe(150);
  });

  it("une valeur trafiquée retombe sur une page, ou est bornée", () => {
    expect(readShownCount("abc", 50)).toBe(50);
    expect(readShownCount("0", 50)).toBe(50);
    expect(readShownCount("-50", 50)).toBe(50);
    expect(readShownCount("999999", 20)).toBe(10_000);
  });
});

describe("dates des lignes", () => {
  const now = new Date("2026-12-15T14:05:00Z");

  it("« aujourd'hui » et « demain » à l'heure du Maroc, sinon rien", () => {
    expect(relativeDayOf(new Date("2026-12-15T23:30:00Z"), now, CASABLANCA)).toBe("today");
    expect(relativeDayOf(new Date("2026-12-16T00:00:00Z"), now, CASABLANCA)).toBe("tomorrow");
    expect(relativeDayOf(new Date("2026-12-17T09:00:00Z"), now, CASABLANCA)).toBeNull();
    expect(relativeDayOf(new Date("2026-12-14T09:00:00Z"), now, CASABLANCA)).toBeNull();
  });

  it("le jour en toutes lettres, l'année ajoutée hors de l'année en cours", () => {
    const today = Date.UTC(2026, 11, 15);
    expect(formatClientDay(Date.UTC(2026, 11, 16), today, "fr")).toBe("mercredi 16 décembre");
    expect(formatClientDay(Date.UTC(2027, 0, 4), today, "fr")).toBe("lundi 4 janvier 2027");
    expect(formatClientDay(Date.UTC(2027, 0, 4), today, "ar")).toBe(
      `${formatAgendaDay(Date.UTC(2027, 0, 4), "ar")} 2027`,
    );
  });

  it("à venir = non annulé qui commence après maintenant", () => {
    expect(isUpcomingAppointment({ startsAt: new Date("2026-12-15T15:00:00Z"), status: "BOOKED" }, now)).toBe(
      true,
    );
    expect(isUpcomingAppointment({ startsAt: now, status: "CONFIRMED" }, now)).toBe(false);
    expect(
      isUpcomingAppointment({ startsAt: new Date("2026-12-15T15:00:00Z"), status: "CANCELLED" }, now),
    ).toBe(false);
  });
});
