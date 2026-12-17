import { describe, expect, it } from "vitest";
import {
  AGENDA_VIEWS_VISIBLE_DEFAULT,
  REMINDERS_VISIBLE_DEFAULT,
  areAgendaViewsVisible,
  areRemindersVisible,
} from "./feature-flags";

// Ticket 016-a, CA7 ; ticket 016-c, CA8 et CA11 ; ADR 008, point 6.
describe("interrupteur AGENDA_VIEWS_VISIBLE", () => {
  it("allumé par défaut depuis le ticket 016-c (rien à saisir sur l'hébergeur)", () => {
    expect(AGENDA_VIEWS_VISIBLE_DEFAULT).toBe(true);
    expect(areAgendaViewsVisible({})).toBe(true);
  });

  it("« true » l'allume, « false » l'éteint", () => {
    expect(areAgendaViewsVisible({ AGENDA_VIEWS_VISIBLE: "true" })).toBe(true);
    expect(areAgendaViewsVisible({ AGENDA_VIEWS_VISIBLE: "false" })).toBe(false);
  });

  it.each(["", "1", "TRUE", "oui"])("« %s » : valeur par défaut", (value) => {
    expect(areAgendaViewsVisible({ AGENDA_VIEWS_VISIBLE: value })).toBe(AGENDA_VIEWS_VISIBLE_DEFAULT);
  });
});

// Ticket 018 (décision de l'architecte du 2026-12-16) : ce que P6 dit des messages WhatsApp.
describe("interrupteur REMINDERS_VISIBLE", () => {
  it("éteint par défaut, et il le reste (allumé seulement avec WHATSAPP_MODE=real)", () => {
    expect(REMINDERS_VISIBLE_DEFAULT).toBe(false);
    expect(areRemindersVisible({})).toBe(false);
  });

  it("« true » l'allume, « false » l'éteint", () => {
    expect(areRemindersVisible({ REMINDERS_VISIBLE: "true" })).toBe(true);
    expect(areRemindersVisible({ REMINDERS_VISIBLE: "false" })).toBe(false);
  });

  it("ne lit pas WHATSAPP_MODE", () => {
    expect(areRemindersVisible({ WHATSAPP_MODE: "real" })).toBe(false);
  });

  it.each(["", "1", "TRUE", "oui"])("« %s » : valeur par défaut", (value) => {
    expect(areRemindersVisible({ REMINDERS_VISIBLE: value })).toBe(REMINDERS_VISIBLE_DEFAULT);
  });
});
