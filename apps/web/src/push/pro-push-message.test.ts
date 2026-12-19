import { describe, expect, it } from "vitest";
import { buildProPushMessage } from "./pro-push-message";

// Ticket 024 (CA5 ; S-061, S-062) : nom et date entière à l'heure du Maroc, langue du professionnel, P6 à l'appui,
// rien d'autre.
const APPOINTMENT_ID = "0b8f1c2e-1111-4222-8333-944455556666";
const NBSP = "\u00A0";
const base = {
  appointmentId: APPOINTMENT_ID,
  bookedName: "Karim Benali",
  // Le Maroc est à GMT toute l'année depuis le 2026-09-20 : 14 h 30 GMT = 14 h 30 au Maroc.
  startsAt: new Date("2026-12-22T14:30:00Z"),
  timeZone: "Africa/Casablanca",
  locale: "fr" as const,
};

describe("contenu d'une notification au professionnel", () => {
  it("réservation en français : titre, nom, date entière, P6, étiquette = rendez-vous", () => {
    expect(buildProPushMessage("BOOKED", base)).toEqual({
      message: {
        title: "Nouveau rendez-vous",
        body: `Karim Benali · mardi 22 décembre à 14${NBSP}h${NBSP}30`,
        url: `/pro/rendez-vous/${APPOINTMENT_ID}`,
        tag: APPOINTMENT_ID,
        lang: "fr",
      },
      topic: "0b8f1c2e111142228333944455556666",
    });
  });

  it("arabe : « 14:30 », mois marocain, nom latin isolé", () => {
    const { message } = buildProPushMessage("CONFIRMED", { ...base, locale: "ar" });
    expect(message.title).toBe("تم تأكيد موعد");
    expect(message.body).toBe("\u2068Karim Benali\u2069 · الثلاثاء 22 دجنبر على الساعة 14:30");
    expect(message.lang).toBe("ar");
  });

  it("rendez-vous du jour même ou du lendemain : toujours la date entière, jamais « aujourd'hui » ni « demain »", () => {
    for (const startsAt of [new Date(), new Date(Date.now() + 24 * 60 * 60 * 1000)]) {
      for (const locale of ["fr", "ar"] as const) {
        const { message } = buildProPushMessage("CANCELLED", { ...base, startsAt, locale });
        expect(message.body).not.toMatch(/aujourd|demain|اليوم|غد/);
        expect(message.body).toMatch(/\d/);
      }
    }
  });

  it("aucun numéro de téléphone, identifiant de client, mode ni métier dans ce qui part", () => {
    const sent = JSON.stringify(buildProPushMessage("BOOKED", base));
    expect(Object.keys(buildProPushMessage("BOOKED", base).message).sort()).toEqual([
      "body",
      "lang",
      "tag",
      "title",
      "url",
    ]);
    expect(sent).not.toMatch(/\+212|visio|place|VIDEO|IN_PERSON|clientId/i);
  });
});
