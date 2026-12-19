import { getVideoJoinState } from "@rdv/domain";
import { describe, expect, it } from "vitest";
import {
  buildClientAppointmentView,
  cancelConfirmPath,
  type ClientAppointmentState,
  clientAppointmentPath,
  clientVideoPath,
  isCancelConfirmParam,
  noticeAfterReply,
  parseNoticeParams,
} from "./client-appointment-view";

// Ticket 021-e : ce que montre l'écran C4 selon l'état du rendez-vous (maquette, parties 2, 4 et 5 ; CA1, CA6).
const STARTS_AT = new Date("2027-01-12T16:00:00Z");
const ENDS_AT = new Date("2027-01-12T17:00:00Z");
const MINUTE_MS = 60_000;
const BEFORE = new Date(STARTS_AT.getTime() - MINUTE_MS);

function state(overrides: Partial<ClientAppointmentState> = {}): ClientAppointmentState {
  return { status: "BOOKED", cancelledBy: null, startsAt: STARTS_AT, endsAt: ENDS_AT, ...overrides };
}

describe("état de l'écran C4", () => {
  it("réservé, pas commencé : phrase, « Je confirme » et « Annuler »", () => {
    expect(buildClientAppointmentView(state(), BEFORE)).toEqual({
      phase: "BOOKED",
      tag: "booked",
      isStruckThrough: false,
      hasQuestion: true,
      canConfirm: true,
      canCancel: true,
      canRebook: false,
      info: null,
      notice: null,
      video: null,
      canJoinVideo: false,
    });
  });

  it("confirmé, pas commencé : seulement « Annuler »", () => {
    expect(buildClientAppointmentView(state({ status: "CONFIRMED" }), BEFORE)).toMatchObject({
      phase: "CONFIRMED",
      tag: "confirmed",
      hasQuestion: false,
      canConfirm: false,
      canCancel: true,
      canRebook: false,
    });
  });

  it("« Annuler » présent 1 minute avant le début, absent à l'heure de début", () => {
    expect(buildClientAppointmentView(state(), BEFORE).canCancel).toBe(true);
    const started = buildClientAppointmentView(state({ status: "CONFIRMED" }), STARTS_AT);
    expect(started).toMatchObject({
      phase: "STARTED",
      tag: "confirmed",
      canConfirm: false,
      canCancel: false,
      canRebook: false,
      info: "started",
    });
  });

  it("passé (heure de fin atteinte) : étiquette « Passé » et « Choisir un autre créneau »", () => {
    expect(buildClientAppointmentView(state(), ENDS_AT)).toMatchObject({
      phase: "PAST",
      tag: "past",
      canCancel: false,
      canRebook: true,
      info: null,
    });
  });

  it("annulé par le client : barré, « Choisir un autre créneau »", () => {
    expect(
      buildClientAppointmentView(state({ status: "CANCELLED", cancelledBy: "CLIENT" }), BEFORE),
    ).toMatchObject({
      phase: "CANCELLED_BY_CLIENT",
      tag: "cancelled",
      isStruckThrough: true,
      canConfirm: false,
      canCancel: false,
      canRebook: true,
      info: null,
    });
  });

  it("annulé par le professionnel : information, « Choisir un autre créneau », même après la fin", () => {
    for (const now of [BEFORE, ENDS_AT]) {
      expect(
        buildClientAppointmentView(state({ status: "CANCELLED", cancelledBy: "PROFESSIONAL" }), now),
      ).toMatchObject({
        phase: "CANCELLED_BY_PRO",
        tag: "cancelled",
        canRebook: true,
        info: "cancelledByPro",
      });
    }
  });
});

// Ticket 022-d (maquette `c5-visio.md`, partie 2.5 et critère 14 ; décision 46) : rendez-vous en visio, interrupteur
// `VIDEO_VISIBLE` allumé (la page passe alors l'état du domaine). Fenêtre : 15:45 → 17:30.
describe("écran C4 : visio (ticket 022-d)", () => {
  const OPENS_AT = new Date(STARTS_AT.getTime() - 15 * MINUTE_MS);
  const CLOSES_AT = new Date(ENDS_AT.getTime() + 30 * MINUTE_MS);
  const viewAt = (now: Date, overrides: Partial<ClientAppointmentState> = {}) => {
    const appointment = state(overrides);
    return buildClientAppointmentView(
      appointment,
      now,
      null,
      getVideoJoinState({ ...appointment, mode: "VIDEO" }, now),
    );
  };

  it("une minute avant l'ouverture : heure d'ouverture, barre inchangée (« Je confirme », « Annuler »)", () => {
    expect(viewAt(new Date(OPENS_AT.getTime() - MINUTE_MS))).toMatchObject({
      phase: "BOOKED",
      hasQuestion: true,
      canConfirm: true,
      canCancel: true,
      canJoinVideo: false,
      video: { kind: "OPENS_LATER", opensAt: OPENS_AT, msUntilOpen: MINUTE_MS },
    });
  });

  it("à l'ouverture : « Rejoindre la visio », « Je confirme » et la phrase disparaissent, « Annuler » reste", () => {
    expect(viewAt(OPENS_AT)).toMatchObject({
      phase: "BOOKED",
      tag: "booked",
      hasQuestion: false,
      canConfirm: false,
      canCancel: true,
      canJoinVideo: true,
      video: { kind: "OPEN" },
    });
  });

  it("au début : « Rejoindre la visio » seul, sans « Votre rendez-vous a commencé… »", () => {
    expect(viewAt(STARTS_AT, { status: "CONFIRMED" })).toMatchObject({
      phase: "STARTED",
      tag: "confirmed",
      canConfirm: false,
      canCancel: false,
      canRebook: false,
      canJoinVideo: true,
      info: null,
    });
  });

  it("après la fin, fenêtre encore ouverte : on peut encore rejoindre (statut gardé, pas « Passé »)", () => {
    expect(viewAt(ENDS_AT)).toMatchObject({
      phase: "STARTED",
      tag: "booked",
      canRebook: false,
      canJoinVideo: true,
    });
  });

  it("à la fermeture : état « Passé » de l'étape 5, aucun bouton visio", () => {
    expect(viewAt(CLOSES_AT)).toMatchObject({
      phase: "PAST",
      tag: "past",
      canRebook: true,
      canJoinVideo: false,
      video: null,
    });
  });

  it("annulé : état « Annulé », aucun bouton visio", () => {
    expect(viewAt(OPENS_AT, { status: "CANCELLED", cancelledBy: "CLIENT" })).toMatchObject({
      phase: "CANCELLED_BY_CLIENT",
      canJoinVideo: false,
      video: null,
    });
  });

  it("échec de « Rejoindre la visio » après le début : le message d'échec est montré", () => {
    const appointment = state();
    const view = buildClientAppointmentView(
      appointment,
      STARTS_AT,
      "errorFailed",
      getVideoJoinState({ ...appointment, mode: "VIDEO" }, STARTS_AT),
    );
    expect(view.notice).toBe("errorFailed");
    expect(buildClientAppointmentView(appointment, STARTS_AT, "errorFailed").notice).toBeNull();
  });

  it("interrupteur éteint (aucun état passé) : C4 de l'étape 5, inchangé", () => {
    expect(buildClientAppointmentView(state(), OPENS_AT)).toMatchObject({
      canConfirm: true,
      hasQuestion: true,
      canJoinVideo: false,
      video: null,
    });
    expect(buildClientAppointmentView(state(), STARTS_AT)).toMatchObject({ info: "started" });
  });

  it("adresse de l'écran C5 pour le nouveau lien de visio", () => {
    expect(clientVideoPath("abc_DEF-123")).toBe("/visio/abc_DEF-123");
  });
});

describe("message en haut de l'écran", () => {
  it("n'est montré que s'il dit vrai sur l'état lu", () => {
    expect(buildClientAppointmentView(state({ status: "CONFIRMED" }), BEFORE, "confirmed").notice).toBe(
      "confirmed",
    );
    expect(buildClientAppointmentView(state(), BEFORE, "confirmed").notice).toBeNull();
    expect(
      buildClientAppointmentView(state({ status: "CANCELLED", cancelledBy: "CLIENT" }), BEFORE, "cancelled")
        .notice,
    ).toBe("cancelled");
    expect(
      buildClientAppointmentView(
        state({ status: "CANCELLED", cancelledBy: "PROFESSIONAL" }),
        BEFORE,
        "cancelled",
      ).notice,
    ).toBeNull();
    expect(buildClientAppointmentView(state(), BEFORE, "errorStarted").notice).toBeNull();
    expect(buildClientAppointmentView(state(), BEFORE, "errorFailed").notice).toBe("errorFailed");
  });

  it("l'erreur remplace l'information qui dit la même chose", () => {
    const started = buildClientAppointmentView(state(), STARTS_AT, "errorStarted");
    expect(started).toMatchObject({ notice: "errorStarted", info: null });
    const byPro = buildClientAppointmentView(
      state({ status: "CANCELLED", cancelledBy: "PROFESSIONAL" }),
      BEFORE,
      "errorCancelledByPro",
    );
    expect(byPro).toMatchObject({ notice: "errorCancelledByPro", info: null });
  });
});

describe("adresse de C4", () => {
  it("lit et écrit les messages de retour", () => {
    expect(parseNoticeParams({ fait: "confirme" })).toBe("confirmed");
    expect(parseNoticeParams({ fait: "annule" })).toBe("cancelled");
    expect(parseNoticeParams({ erreur: "commence" })).toBe("errorStarted");
    expect(parseNoticeParams({ erreur: "annule-par-pro" })).toBe("errorCancelledByPro");
    expect(parseNoticeParams({ erreur: "echec" })).toBe("errorFailed");
    expect(parseNoticeParams({ fait: ["annule", "confirme"] })).toBe("cancelled");
    expect(parseNoticeParams({ fait: "toString" })).toBeNull();
    expect(parseNoticeParams({ erreur: "inconnue" })).toBeNull();
    expect(parseNoticeParams({})).toBeNull();
    expect(clientAppointmentPath("Abc_-1", "cancelled")).toBe("/rdv/Abc_-1?fait=annule");
    expect(clientAppointmentPath("Abc_-1", "errorCancelledByPro")).toBe("/rdv/Abc_-1?erreur=annule-par-pro");
    expect(clientAppointmentPath("Abc_-1")).toBe("/rdv/Abc_-1");
    expect(cancelConfirmPath("Abc_-1")).toBe("/rdv/Abc_-1?annuler");
  });

  it("ouvre la confirmation d'annulation par `?annuler`, avec ou sans valeur", () => {
    expect(isCancelConfirmParam("")).toBe(true);
    expect(isCancelConfirmParam("1")).toBe(true);
    expect(isCancelConfirmParam(undefined)).toBe(false);
  });
});

describe("message après un envoi", () => {
  it("réussite, et second envoi sans effet qui redit la réussite", () => {
    const ids = { appointmentId: "rdv-1", professionalId: "pro-1" };
    expect(noticeAfterReply("CONFIRM", { kind: "APPLIED", status: "CONFIRMED", ...ids })).toBe("confirmed");
    expect(noticeAfterReply("CANCEL", { kind: "APPLIED", status: "CANCELLED", ...ids })).toBe("cancelled");
    expect(
      noticeAfterReply("CONFIRM", {
        kind: "IGNORED",
        reason: "ALREADY_CONFIRMED",
        status: "CONFIRMED",
        cancelledBy: null,
      }),
    ).toBe("confirmed");
    expect(
      noticeAfterReply("CANCEL", {
        kind: "IGNORED",
        reason: "APPOINTMENT_CANCELLED",
        status: "CANCELLED",
        cancelledBy: "CLIENT",
      }),
    ).toBe("cancelled");
  });

  it("annulé par le professionnel ou commencé entre-temps", () => {
    const byPro = {
      kind: "IGNORED",
      reason: "APPOINTMENT_CANCELLED",
      status: "CANCELLED",
      cancelledBy: "PROFESSIONAL",
    } as const;
    expect(noticeAfterReply("CANCEL", byPro)).toBe("errorCancelledByPro");
    expect(noticeAfterReply("CONFIRM", byPro)).toBe("errorCancelledByPro");
    const started = {
      kind: "IGNORED",
      reason: "APPOINTMENT_PAST",
      status: "BOOKED",
      cancelledBy: null,
    } as const;
    expect(noticeAfterReply("CANCEL", started)).toBe("errorStarted");
    expect(noticeAfterReply("CONFIRM", started)).toBeNull();
  });

  it("« Je confirme » après une annulation par le client : rien, l'écran montre l'état annulé", () => {
    expect(
      noticeAfterReply("CONFIRM", {
        kind: "IGNORED",
        reason: "APPOINTMENT_CANCELLED",
        status: "CANCELLED",
        cancelledBy: "CLIENT",
      }),
    ).toBeNull();
    expect(noticeAfterReply("CONFIRM", { kind: "NOT_FOUND" })).toBeNull();
  });
});
