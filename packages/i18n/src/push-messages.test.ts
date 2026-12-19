import { describe, expect, it } from "vitest";
import { buildProPushText, buildTestPushText, formatPushWhen } from "./push-messages";

// Ticket 024 (CA5 ; textes du PO du 2026-12-19, S-061 et S-062) : titre = ce qui s'est passé, ligne = qui et quand,
// toujours la date entière.
const TUESDAY_22 = { year: 2026, month: 12, dayOfMonth: 22, weekday: 2 };
const MONDAY_21 = { year: 2026, month: 12, dayOfMonth: 21, weekday: 1 };
const FSI = "\u2068";
const PDI = "\u2069";

describe("texte des notifications au professionnel", () => {
  it("réservation, français : « Nouveau rendez-vous », nom et date entière", () => {
    expect(
      buildProPushText("fr", "BOOKED", { clientName: "Karim Benali", date: TUESDAY_22, time: "14 h 30" }),
    ).toEqual({ title: "Nouveau rendez-vous", body: "Karim Benali · mardi 22 décembre à 14 h 30" });
  });

  it("confirmation et annulation : titre de l'événement, même ligne", () => {
    const variables = { clientName: "Salma El Idrissi", date: MONDAY_21, time: "17 h 00" };
    expect(buildProPushText("fr", "CONFIRMED", variables)).toEqual({
      title: "Rendez-vous confirmé",
      body: "Salma El Idrissi · lundi 21 décembre à 17 h 00",
    });
    expect(buildProPushText("fr", "CANCELLED", variables).title).toBe("Rendez-vous annulé par le client");
  });

  it("arabe : mois marocain, heure 14:30, nom latin isolé", () => {
    expect(
      buildProPushText("ar", "BOOKED", { clientName: "Karim Benali", date: TUESDAY_22, time: "14:30" }),
    ).toEqual({ title: "موعد جديد", body: `${FSI}Karim Benali${PDI} · الثلاثاء 22 دجنبر على الساعة 14:30` });
    expect(
      buildProPushText("ar", "CONFIRMED", { clientName: "كريم", date: MONDAY_21, time: "09:00" }).title,
    ).toBe("تم تأكيد موعد");
    expect(
      buildProPushText("ar", "CANCELLED", { clientName: "كريم", date: MONDAY_21, time: "09:00" }).title,
    ).toBe("موعد ألغاه الزبون");
  });

  it("jamais « aujourd'hui » ni « demain » : la date reste écrite en entier", () => {
    for (const locale of ["fr", "ar"] as const) {
      const text = formatPushWhen(locale, MONDAY_21, "9 h 00");
      expect(text).not.toMatch(/aujourd|demain|اليوم|غدا|غدًا/);
    }
    expect(formatPushWhen("fr", { year: 2027, month: 1, dayOfMonth: 1, weekday: 5 }, "9 h 00")).toBe(
      "vendredi 1er janvier à 9 h 00",
    );
  });

  it("un nom très long est envoyé entier ; « $& » ou « {when} » dans un nom restent tels quels", () => {
    const long = "A".repeat(60);
    expect(
      buildProPushText("fr", "BOOKED", { clientName: long, date: TUESDAY_22, time: "8 h 00" }).body,
    ).toBe(`${long} · mardi 22 décembre à 8 h 00`);
    expect(
      buildProPushText("fr", "BOOKED", { clientName: "$& {when}", date: TUESDAY_22, time: "8 h 00" }).body,
    ).toBe("$& {when} · mardi 22 décembre à 8 h 00");
  });

  it("notification d'essai", () => {
    expect(buildTestPushText("fr")).toEqual({
      title: "Notifications activées",
      body: "Rendo vous préviendra ici quand un client réserve, confirme ou annule.",
    });
    expect(buildTestPushText("ar").title).toBe("تم تفعيل الإشعارات");
  });
});
