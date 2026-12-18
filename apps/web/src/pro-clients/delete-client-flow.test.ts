import { describe, expect, it } from "vitest";
import {
  PATH_AFTER_DELETION,
  deleteConfirmContent,
  deletedClientCookieOptions,
  isDeleteChangedAnnounced,
  isDeleteConfirmRequested,
  pathAfterDeleteChanged,
  readShownUpcomingCount,
  withoutDeleteChangedAnnounce,
  isDeletionAnnounced,
  readDeletedClientName,
  withoutDeletionAnnounce,
} from "./delete-client-flow";

// Ticket 035 : « Supprimer ce client » sur P8.

describe("ouverture de la confirmation sans JavaScript", () => {
  it("`?supprimer` ouvre l'encadré, quelle que soit sa valeur", () => {
    expect(isDeleteConfirmRequested({ supprimer: "" })).toBe(true);
    expect(isDeleteConfirmRequested({ supprimer: ["1", "2"] })).toBe(true);
    expect(isDeleteConfirmRequested({})).toBe(false);
    expect(isDeleteConfirmRequested({ annuler: "" })).toBe(false);
  });
});

describe("contenu de l'encadré", () => {
  it("compte tous les rendez-vous, annulés compris, et ceux à venir à part", () => {
    expect(deleteConfirmContent({ upcoming: 2, past: 9, cancelled: 1 })).toEqual({
      totalCount: 12,
      upcomingCount: 2,
      hasUpcoming: true,
    });
  });

  it("sans rendez-vous à venir : pas de ligne sur les créneaux ni sur les messages", () => {
    expect(deleteConfirmContent({ upcoming: 0, past: 1, cancelled: 1 })).toEqual({
      totalCount: 2,
      upcomingCount: 0,
      hasUpcoming: false,
    });
  });

  it("client sans aucun rendez-vous, puis client de 200 rendez-vous", () => {
    expect(deleteConfirmContent({ upcoming: 0, past: 0, cancelled: 0 }).totalCount).toBe(0);
    expect(deleteConfirmContent({ upcoming: 3, past: 190, cancelled: 7 })).toEqual({
      totalCount: 200,
      upcomingCount: 3,
      hasUpcoming: true,
    });
  });
});

describe("message sur P7 après la suppression", () => {
  it("retour à « Vos clients » avec l'annonce dans l'adresse, sans le nom", () => {
    expect(PATH_AFTER_DELETION).toBe("/pro/clients?supprime=1");
  });

  it("le nom vient du témoin, seulement si l'adresse annonce la suppression", () => {
    expect(readDeletedClientName(true, "Youssef El Idrissi")).toBe("Youssef El Idrissi");
    expect(readDeletedClientName(false, "Youssef El Idrissi")).toBeNull();
    expect(readDeletedClientName(true, undefined)).toBeNull();
    expect(readDeletedClientName(true, "   ")).toBeNull();
    expect(readDeletedClientName(true, "x".repeat(500))).toHaveLength(60);
  });

  it("l'annonce n'est lue que sous la forme `supprime=1`", () => {
    expect(isDeletionAnnounced({ supprime: "1" })).toBe(true);
    expect(isDeletionAnnounced({ supprime: ["1"] })).toBe(true);
    expect(isDeletionAnnounced({ supprime: "oui" })).toBe(false);
    expect(isDeletionAnnounced({})).toBe(false);
  });

  it("témoin court, limité aux pages des clients, illisible par les scripts", () => {
    expect(deletedClientCookieOptions(true)).toEqual({
      path: "/pro/clients",
      maxAge: 60,
      httpOnly: true,
      sameSite: "lax",
      secure: true,
    });
    expect(deletedClientCookieOptions(false).secure).toBe(false);
  });
});

describe("message lu une fois (revue + QA du 035)", () => {
  it("l'annonce quitte l'adresse, les autres paramètres restent", () => {
    expect(withoutDeletionAnnounce("?supprime=1")).toBe("/pro/clients");
    expect(withoutDeletionAnnounce("?q=Imane&supprime=1")).toBe("/pro/clients?q=Imane");
    expect(withoutDeletionAnnounce("")).toBe("/pro/clients");
  });
});

// Ticket 048 : nombres revérifiés au moment du « Oui ».
describe("refus quand les nombres ont changé", () => {
  const ID = "0b9e4a52-6c4e-4f43-9d7b-1f0a2b3c4d5e";

  it("réaffiche la fiche, encadré ouvert, avec l'annonce", () => {
    expect(pathAfterDeleteChanged(ID)).toBe(`/pro/clients/${ID}?supprimer&verifier=1`);
  });

  it("`?verifier=1` seulement annonce le refus", () => {
    expect(isDeleteChangedAnnounced({ supprimer: "", verifier: "1" })).toBe(true);
    expect(isDeleteChangedAnnounced({ verifier: ["1", "2"] })).toBe(true);
    expect(isDeleteChangedAnnounced({ verifier: "" })).toBe(false);
    expect(isDeleteChangedAnnounced({})).toBe(false);
  });

  it("l'annonce quitte l'adresse, le reste est gardé", () => {
    const path = `/pro/clients/${ID}`;
    expect(withoutDeleteChangedAnnounce(path, "?supprimer&verifier=1")).toBe(`${path}?supprimer`);
    expect(withoutDeleteChangedAnnounce(path, "?n=40&supprimer&verifier=1")).toBe(`${path}?n=40&supprimer`);
    expect(withoutDeleteChangedAnnounce(path, "?verifier=1")).toBe(path);
    expect(withoutDeleteChangedAnnounce(path, "")).toBe(path);
  });

  it("nombre annoncé : un entier positif ou nul, sinon 0 (le plus prudent)", () => {
    expect(readShownUpcomingCount(3)).toBe(3);
    expect(readShownUpcomingCount(0)).toBe(0);
    expect(readShownUpcomingCount(-1)).toBe(0);
    expect(readShownUpcomingCount(1.5)).toBe(0);
    expect(readShownUpcomingCount("2")).toBe(0);
    expect(readShownUpcomingCount(undefined)).toBe(0);
    expect(readShownUpcomingCount(Number.POSITIVE_INFINITY)).toBe(0);
  });
});
