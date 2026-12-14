import { describe, expect, it } from "vitest";
import { DEFAULT_IS_VIDEO_VISIBLE, selectReminderTemplate } from "./reminder-template";

describe("choix du modèle WhatsApp", () => {
  it("l'interrupteur VIDEO_VISIBLE est faux par défaut", () => {
    expect(DEFAULT_IS_VIDEO_VISIBLE).toBe(false);
  });

  it.each(["DAY_BEFORE", "HOUR_BEFORE"] as const)(
    "%s en visio, visio cachée (défaut) → rappel_sur_place",
    (kind) => {
      expect(selectReminderTemplate({ kind, mode: "VIDEO", locale: "fr" })).toEqual({
        templateName: "rappel_sur_place",
        locale: "fr",
      });
    },
  );

  it("rappel en visio, visio visible → rappel_visio, dans la langue du rendez-vous", () => {
    expect(selectReminderTemplate({ kind: "HOUR_BEFORE", mode: "VIDEO", locale: "ar" }, true)).toEqual({
      templateName: "rappel_visio",
      locale: "ar",
    });
  });

  it.each([true, false])("rappel sur place → rappel_sur_place (visio visible : %s)", (isVideoVisible) => {
    expect(
      selectReminderTemplate({ kind: "DAY_BEFORE", mode: "IN_PERSON", locale: "ar" }, isVideoVisible),
    ).toEqual({ templateName: "rappel_sur_place", locale: "ar" });
  });

  it.each(["VIDEO", "IN_PERSON"] as const)(
    "message d'annulation par le professionnel (%s) → annulation_par_le_professionnel",
    (mode) => {
      expect(selectReminderTemplate({ kind: "CANCELLED_BY_PROFESSIONAL", mode, locale: "fr" }, true)).toEqual(
        {
          templateName: "annulation_par_le_professionnel",
          locale: "fr",
        },
      );
    },
  );
});
