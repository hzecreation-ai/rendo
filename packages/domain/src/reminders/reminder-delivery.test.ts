import { describe, expect, it } from "vitest";
import { nextReminderStatusOnDelivery, readReminderReplyButton } from "./reminder-delivery";

describe("nextReminderStatusOnDelivery", () => {
  it("avance de SENT à DELIVERED puis à READ", () => {
    expect(nextReminderStatusOnDelivery("SENT", "DELIVERED")).toBe("DELIVERED");
    expect(nextReminderStatusOnDelivery("DELIVERED", "READ")).toBe("READ");
    expect(nextReminderStatusOnDelivery("SENT", "READ")).toBe("READ");
  });

  it("ne revient jamais en arrière (statuts dans le désordre)", () => {
    expect(nextReminderStatusOnDelivery("READ", "DELIVERED")).toBeNull();
    expect(nextReminderStatusOnDelivery("READ", "SENT")).toBeNull();
    expect(nextReminderStatusOnDelivery("DELIVERED", "SENT")).toBeNull();
  });

  it("un même statut reçu deux fois ne change rien", () => {
    expect(nextReminderStatusOnDelivery("SENT", "SENT")).toBeNull();
    expect(nextReminderStatusOnDelivery("READ", "READ")).toBeNull();
  });

  it("FAILED ne remplace que SENT, et reste définitif", () => {
    expect(nextReminderStatusOnDelivery("SENT", "FAILED")).toBe("FAILED");
    expect(nextReminderStatusOnDelivery("DELIVERED", "FAILED")).toBeNull();
    expect(nextReminderStatusOnDelivery("READ", "FAILED")).toBeNull();
    expect(nextReminderStatusOnDelivery("FAILED", "DELIVERED")).toBeNull();
    expect(nextReminderStatusOnDelivery("FAILED", "READ")).toBeNull();
  });

  it("un rappel prévu ou sauté ne change pas", () => {
    for (const incoming of ["SENT", "DELIVERED", "READ", "FAILED"] as const) {
      expect(nextReminderStatusOnDelivery("PLANNED", incoming)).toBeNull();
      expect(nextReminderStatusOnDelivery("SKIPPED", incoming)).toBeNull();
    }
  });
});

describe("readReminderReplyButton", () => {
  const labels = { confirm: ["Je confirme", "أؤكد الموعد"], cancel: ["J'annule", "أُلغي الموعد"] };

  it("reconnaît le libellé français ou arabe mis par Meta dans la charge", () => {
    expect(readReminderReplyButton({ payload: "Je confirme", text: "Je confirme" }, labels)).toBe("CONFIRM");
    expect(readReminderReplyButton({ payload: "J'annule", text: "J'annule" }, labels)).toBe("CANCEL");
    expect(readReminderReplyButton({ payload: "أؤكد الموعد", text: "أؤكد الموعد" }, labels)).toBe("CONFIRM");
    expect(readReminderReplyButton({ payload: "أُلغي الموعد", text: "أُلغي الموعد" }, labels)).toBe("CANCEL");
  });

  it("reconnaît une charge propre CONFIRM / CANCEL si elle est déclarée à l'envoi", () => {
    expect(readReminderReplyButton({ payload: "CONFIRM", text: "Je confirme" }, labels)).toBe("CONFIRM");
    expect(readReminderReplyButton({ payload: "cancel", text: "" }, labels)).toBe("CANCEL");
  });

  it("tolère l'apostrophe typographique, la casse et les espaces", () => {
    expect(readReminderReplyButton({ payload: " J\u2019ANNULE ", text: "" }, labels)).toBe("CANCEL");
    expect(readReminderReplyButton({ payload: "je  confirme", text: "" }, labels)).toBe("CONFIRM");
  });

  it("lit le libellé si la charge est inconnue", () => {
    expect(readReminderReplyButton({ payload: "xyz", text: "J'annule" }, labels)).toBe("CANCEL");
  });

  it("autre bouton (exemple officiel « Unsubscribe ») ou vide : non reconnu", () => {
    expect(readReminderReplyButton({ payload: "Unsubscribe", text: "Unsubscribe" }, labels)).toBeUndefined();
    expect(readReminderReplyButton({ payload: "", text: "" }, labels)).toBeUndefined();
    expect(readReminderReplyButton({ payload: "Rejoindre la visio", text: "" }, labels)).toBeUndefined();
  });
});
