import { AGENDA_PATH } from "@rdv/domain";
import { describe, expect, it } from "vitest";
import { AGENDA_VIEW_COOKIE, agendaViewCookieOptions } from "./agenda-view-cookie";

describe("cookie agendaView (ticket 016-b ; ADR 008, point 2)", () => {
  it("s'appelle agendaView, limité à l'agenda, HttpOnly, SameSite=Lax, gardé un an", () => {
    expect(AGENDA_VIEW_COOKIE).toBe("agendaView");
    expect(agendaViewCookieOptions(true)).toEqual({
      path: AGENDA_PATH,
      maxAge: 31_536_000,
      httpOnly: true,
      sameSite: "lax",
      secure: true,
    });
  });

  it("Secure seulement quand le site est servi en HTTPS (WebKit refuse un cookie Secure reçu en HTTP)", () => {
    expect(agendaViewCookieOptions(true).secure).toBe(true);
    expect(agendaViewCookieOptions(false).secure).toBe(false);
  });
});
