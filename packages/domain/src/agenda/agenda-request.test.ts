import { describe, expect, it } from "vitest";
import {
  buildAgendaHref,
  formatAgendaDate,
  getAgendaInstantRange,
  getAgendaPeriod,
  isAgendaView,
  parseAgendaDate,
  resolveAgendaRequest,
  shiftAgendaDay,
} from "./agenda-request";

// Ticket 016-a, CA5 à CA7 ; ADR 008, points 1 et 3 ; S-034.
const TODAY = Date.UTC(2026, 11, 15); // mardi 15 décembre 2026
const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

const base = {
  viewParam: undefined,
  dateParam: undefined,
  storedView: undefined,
  isMobileDevice: false,
  viewsVisible: true,
  today: TODAY,
};

describe("parseAgendaDate", () => {
  it("lit une vraie date AAAA-MM-JJ", () => {
    expect(parseAgendaDate("2026-12-17")).toBe(day("2026-12-17"));
    expect(parseAgendaDate("2028-02-29")).toBe(day("2028-02-29"));
    expect(parseAgendaDate("2020-01-01")).toBe(day("2020-01-01"));
    expect(parseAgendaDate("2099-12-31")).toBe(day("2099-12-31"));
  });

  it.each([
    ["absente", undefined],
    ["vide", ""],
    ["31 février", "2026-02-31"],
    ["29 février d'une année ordinaire", "2027-02-29"],
    ["mois 13", "2026-13-01"],
    ["jour 00", "2026-12-00"],
    ["avant 2020", "2019-12-31"],
    ["après 2099", "2100-01-01"],
    ["sans zéros", "2026-1-5"],
    ["avec heure", "2026-12-17T10:00"],
    ["texte", "demain"],
    ["tableau (paramètre répété)", ["2026-12-17", "2026-12-18"]],
  ])("ignore une date %s", (_label, value) => {
    expect(parseAgendaDate(value)).toBeNull();
  });

  it("écrit un jour au format de l'adresse, aller et retour", () => {
    expect(formatAgendaDate(day("2027-01-03"))).toBe("2027-01-03");
    expect(parseAgendaDate(formatAgendaDate(TODAY))).toBe(TODAY);
  });
});

describe("isAgendaView", () => {
  it("n'accepte que day, week et month", () => {
    expect(["day", "week", "month"].every(isAgendaView)).toBe(true);
    expect(isAgendaView("year")).toBe(false);
    expect(isAgendaView("Day")).toBe(false);
    expect(isAgendaView(undefined)).toBe(false);
  });
});

describe("resolveAgendaRequest : interrupteur éteint (CA7)", () => {
  const off = { ...base, viewsVisible: false };

  it("toujours Jour, sur ordinateur comme sur téléphone", () => {
    expect(resolveAgendaRequest({ ...off, isMobileDevice: false })).toEqual({ view: "day", day: TODAY });
    expect(resolveAgendaRequest({ ...off, isMobileDevice: true })).toEqual({ view: "day", day: TODAY });
  });

  it("ignore ?view=week|month et le cookie, sans erreur ; ?date= marche", () => {
    expect(
      resolveAgendaRequest({ ...off, viewParam: "week", storedView: "month", dateParam: "2026-12-17" }),
    ).toEqual({ view: "day", day: day("2026-12-17") });
    expect(resolveAgendaRequest({ ...off, viewParam: "month" }).view).toBe("day");
  });
});

describe("resolveAgendaRequest : interrupteur allumé (S-034)", () => {
  it("sans choix enregistré : Jour sur téléphone, Semaine sinon", () => {
    expect(resolveAgendaRequest({ ...base, isMobileDevice: true }).view).toBe("day");
    expect(resolveAgendaRequest({ ...base, isMobileDevice: false }).view).toBe("week");
  });

  it("avec un choix enregistré : ce choix, sur tout appareil", () => {
    expect(resolveAgendaRequest({ ...base, storedView: "month", isMobileDevice: true }).view).toBe("month");
    expect(resolveAgendaRequest({ ...base, storedView: "day", isMobileDevice: false }).view).toBe("day");
  });

  it("l'adresse passe avant le choix enregistré (ouvrir un jour depuis le mois ne le change pas)", () => {
    expect(resolveAgendaRequest({ ...base, viewParam: "day", storedView: "month" }).view).toBe("day");
  });

  it("valeurs inconnues ignorées sans erreur", () => {
    expect(resolveAgendaRequest({ ...base, viewParam: "year", storedView: "agenda" }).view).toBe("week");
  });

  it("toujours la période d'aujourd'hui à l'ouverture ; date invalide → aujourd'hui", () => {
    expect(resolveAgendaRequest({ ...base, storedView: "week" }).day).toBe(TODAY);
    expect(resolveAgendaRequest({ ...base, dateParam: "2026-02-30" }).day).toBe(TODAY);
  });
});

describe("buildAgendaHref (ADR 008, point 3)", () => {
  it("interrupteur éteint : /pro?date=… ; « Aujourd'hui » : /pro", () => {
    expect(buildAgendaHref({ view: "day", day: day("2026-12-17"), viewsVisible: false })).toBe(
      "/pro?date=2026-12-17",
    );
    expect(buildAgendaHref({ view: "week", day: day("2026-12-17"), viewsVisible: false })).toBe(
      "/pro?date=2026-12-17",
    );
    expect(buildAgendaHref({ view: "day", day: null, viewsVisible: false })).toBe("/pro");
  });

  it("interrupteur allumé : /pro?view=…&date=… ; « Aujourd'hui » : /pro?view=…", () => {
    expect(buildAgendaHref({ view: "week", day: day("2026-12-17"), viewsVisible: true })).toBe(
      "/pro?view=week&date=2026-12-17",
    );
    expect(buildAgendaHref({ view: "month", day: null, viewsVisible: true })).toBe("/pro?view=month");
  });
});

describe("shiftAgendaDay", () => {
  it("un jour, une semaine, dans le passé comme dans l'avenir (décision 42)", () => {
    expect(shiftAgendaDay("day", TODAY, 1)).toBe(day("2026-12-16"));
    expect(shiftAgendaDay("day", day("2027-01-01"), -1)).toBe(day("2026-12-31"));
    expect(shiftAgendaDay("week", TODAY, -1)).toBe(day("2026-12-08"));
  });

  it("un mois, ramené au dernier jour du mois s'il le faut", () => {
    expect(shiftAgendaDay("month", day("2027-01-31"), 1)).toBe(day("2027-02-28"));
    expect(shiftAgendaDay("month", day("2027-01-15"), -1)).toBe(day("2026-12-15"));
    expect(shiftAgendaDay("month", day("2026-12-15"), 1)).toBe(day("2027-01-15"));
  });
});

describe("getAgendaPeriod et getAgendaInstantRange", () => {
  it("jour : ce jour ; semaine : du lundi au dimanche ; mois : du 1er au 1er", () => {
    expect(getAgendaPeriod("day", TODAY)).toEqual({ first: TODAY, end: day("2026-12-16") });
    expect(getAgendaPeriod("week", TODAY)).toEqual({ first: day("2026-12-14"), end: day("2026-12-21") });
    expect(getAgendaPeriod("week", day("2026-12-20"))).toEqual({
      first: day("2026-12-14"),
      end: day("2026-12-21"),
    });
    expect(getAgendaPeriod("month", TODAY)).toEqual({ first: day("2026-12-01"), end: day("2027-01-01") });
  });

  it("jour du Maroc : de minuit à minuit, heure de Casablanca (GMT depuis le 2026-09-20)", () => {
    expect(getAgendaInstantRange("day", TODAY, "Africa/Casablanca")).toEqual({
      from: new Date("2026-12-15T00:00:00Z"),
      to: new Date("2026-12-16T00:00:00Z"),
    });
  });

  it("dans un autre fuseau, les bornes suivent son minuit (jamais en dur)", () => {
    expect(getAgendaInstantRange("day", TODAY, "Europe/Paris")).toEqual({
      from: new Date("2026-12-14T23:00:00Z"),
      to: new Date("2026-12-15T23:00:00Z"),
    });
  });
});
