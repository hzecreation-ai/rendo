import { describe, expect, it } from "vitest";
import { AGENDA_VIEWS_VISIBLE_DEFAULT, areAgendaViewsVisible } from "./feature-flags";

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
