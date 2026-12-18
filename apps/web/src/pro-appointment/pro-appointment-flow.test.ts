import { describe, expect, it } from "vitest";
import {
  cancelConfirmContent,
  cancelDoneKey,
  isConfirmRequested,
  isOpenedFromClient,
  pathAfterCancellation,
  proAppointmentPath,
  proVideoPath,
  readCancelNotice,
} from "./pro-appointment-flow";

// Ticket 018 : écran P6, règles sans React ni base.
const ID = "8f2c1a0e-1111-4222-8333-944455556666";

describe("adresses", () => {
  it("écran P6 d'un rendez-vous", () => {
    expect(proAppointmentPath(ID)).toBe(`/pro/rendez-vous/${ID}`);
  });

  it("entrée du professionnel dans la visio (écran C5, ticket 022-c)", () => {
    expect(proVideoPath(ID)).toBe(`/pro/rendez-vous/${ID}/visio`);
  });

  it("après « Oui » : ce qui s'est passé, double envoi compris", () => {
    expect(pathAfterCancellation(ID, "CANCELLED")).toBe(`/pro/rendez-vous/${ID}?issue=done`);
    expect(pathAfterCancellation(ID, "ALREADY_CANCELLED_BY_PROFESSIONAL")).toBe(
      `/pro/rendez-vous/${ID}?issue=done`,
    );
    expect(pathAfterCancellation(ID, "CANCELLED_BY_CLIENT")).toBe(
      `/pro/rendez-vous/${ID}?issue=alreadyCancelled`,
    );
    expect(pathAfterCancellation(ID, "STARTED")).toBe(`/pro/rendez-vous/${ID}?issue=started`);
    expect(pathAfterCancellation(ID, "NOT_FOUND")).toBe(`/pro/rendez-vous/${ID}`);
  });

  it("ouvert depuis une fiche client (ticket 019) : ?depuis=client, gardé après « Oui »", () => {
    expect(proAppointmentPath(ID, true)).toBe(`/pro/rendez-vous/${ID}?depuis=client`);
    expect(pathAfterCancellation(ID, "CANCELLED", true)).toBe(
      `/pro/rendez-vous/${ID}?depuis=client&issue=done`,
    );
    expect(pathAfterCancellation(ID, "NOT_FOUND", true)).toBe(`/pro/rendez-vous/${ID}?depuis=client`);
    expect(isOpenedFromClient({ depuis: "client" })).toBe(true);
    expect(isOpenedFromClient({ depuis: ["client", "x"] })).toBe(true);
    expect(isOpenedFromClient({ depuis: "agenda" })).toBe(false);
    expect(isOpenedFromClient({})).toBe(false);
  });

  it("?annuler ouvre la confirmation sans JavaScript", () => {
    expect(isConfirmRequested({ annuler: "" })).toBe(true);
    expect(isConfirmRequested({})).toBe(false);
  });
});

describe("message après « Oui » : seulement s'il dit vrai", () => {
  const none = {
    isCancelledByProfessional: false,
    isCancelledByClient: false,
    hasStartedWithoutCancellation: false,
  };

  it("annulé par vous", () => {
    expect(readCancelNotice("done", { ...none, isCancelledByProfessional: true })).toBe("done");
    expect(readCancelNotice("done", none)).toBeNull();
  });

  it("annulé par le client entre-temps", () => {
    expect(readCancelNotice("alreadyCancelled", { ...none, isCancelledByClient: true })).toBe(
      "alreadyCancelled",
    );
    expect(readCancelNotice("alreadyCancelled", { ...none, isCancelledByProfessional: true })).toBeNull();
  });

  it("commencé entre-temps", () => {
    expect(readCancelNotice("started", { ...none, hasStartedWithoutCancellation: true })).toBe("started");
    expect(readCancelNotice("started", none)).toBeNull();
  });

  it("valeur inconnue, absente ou répétée", () => {
    expect(readCancelNotice("autre", { ...none, isCancelledByProfessional: true })).toBeNull();
    expect(readCancelNotice(undefined, { ...none, isCancelledByProfessional: true })).toBeNull();
    expect(readCancelNotice(["done", "x"], { ...none, isCancelledByProfessional: true })).toBe("done");
  });
});

describe("confirmation selon REMINDERS_VISIBLE (S-046)", () => {
  it("éteint : « Pensez à prévenir… », ni aperçu ni avertissement d'échec", () => {
    expect(
      cancelConfirmContent({
        remindersVisible: false,
        hasFailedMessage: true,
        appointmentLocale: "ar",
        pageLocale: "fr",
      }),
    ).toEqual({
      textKey: "textNoMessage",
      showPreview: false,
      previewLocale: "ar",
      isPreviewInOtherLanguage: false,
      showFailedWarning: false,
    });
    expect(cancelDoneKey(false)).toBe("cancelDoneNoMessage");
  });

  it("allumé : phrase d'envoi, aperçu dans la langue du rendez-vous, avertissement si un message a échoué", () => {
    expect(
      cancelConfirmContent({
        remindersVisible: true,
        hasFailedMessage: true,
        appointmentLocale: "ar",
        pageLocale: "fr",
      }),
    ).toEqual({
      textKey: "text",
      showPreview: true,
      previewLocale: "ar",
      isPreviewInOtherLanguage: true,
      showFailedWarning: true,
    });
    expect(cancelDoneKey(true)).toBe("cancelDone");
  });

  it("allumé, même langue, aucun échec ; langue inconnue → celle de la page", () => {
    expect(
      cancelConfirmContent({
        remindersVisible: true,
        hasFailedMessage: false,
        appointmentLocale: null,
        pageLocale: "ar",
      }),
    ).toMatchObject({ previewLocale: "ar", isPreviewInOtherLanguage: false, showFailedWarning: false });
  });
});
