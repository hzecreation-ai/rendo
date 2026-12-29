import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

// Ticket 016-a, CA7 ; ticket 016-c, CA11 ; ADR 008, point 2 : la route du sélecteur sans JavaScript, sur le modèle du lien de langue.
function visit(query: string) {
  return GET(new NextRequest(`http://localhost/api/pro/agenda/affichage${query}`));
}

function remember(query: string) {
  return POST(new NextRequest(`http://localhost/api/pro/agenda/affichage${query}`, { method: "POST" }));
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("route du sélecteur d'affichage", () => {
  it("interrupteur éteint (AGENDA_VIEWS_VISIBLE=false) : renvoi vers /pro, aucun cookie", () => {
    vi.stubEnv("AGENDA_VIEWS_VISIBLE", "false");
    const response = visit("?view=week&date=2026-12-17");
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/pro");
    expect(response.cookies.get("agendaView")).toBeUndefined();
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("interrupteur allumé par défaut (016-c) : sans variable, le choix est retenu", () => {
    vi.stubEnv("AGENDA_VIEWS_VISIBLE", "");
    const response = visit("?view=month&date=2026-12-17");
    expect(response.headers.get("location")).toBe("/pro?view=month&date=2026-12-17");
    expect(response.cookies.get("agendaView")?.value).toBe("month");
  });

  describe("interrupteur allumé", () => {
    it("retient l'affichage un an sur /pro et renvoie vers l'agenda à la même date", () => {
      vi.stubEnv("AGENDA_VIEWS_VISIBLE", "true");
      const response = visit("?view=week&date=2026-12-17");
      expect(response.status).toBe(303);
      expect(response.headers.get("location")).toBe("/pro?view=week&date=2026-12-17");
      expect(response.headers.get("cache-control")).toBe("no-store");
      const cookie = response.cookies.get("agendaView");
      expect(cookie).toMatchObject({
        value: "week",
        path: "/pro",
        maxAge: 31_536_000,
        httpOnly: true,
        sameSite: "lax",
      });
    });

    it("date absente ou invalide : l'agenda dans cet affichage, aujourd'hui", () => {
      vi.stubEnv("AGENDA_VIEWS_VISIBLE", "true");
      const response = visit("?view=month&date=2026-02-31");
      expect(response.headers.get("location")).toBe("/pro?view=month");
      expect(response.cookies.get("agendaView")?.value).toBe("month");
    });

    it("affichage inconnu : renvoi vers /pro, aucun cookie", () => {
      vi.stubEnv("AGENDA_VIEWS_VISIBLE", "true");
      const response = visit("?view=year");
      expect(response.headers.get("location")).toBe("/pro");
      expect(response.cookies.get("agendaView")).toBeUndefined();
    });

    it("Secure quand l'adresse publique du site est en HTTPS (Render)", () => {
      vi.stubEnv("AGENDA_VIEWS_VISIBLE", "true");
      vi.stubEnv("BETTER_AUTH_URL", "https://rendo.example");
      expect(visit("?view=day").cookies.get("agendaView")?.secure).toBe(true);
      vi.stubEnv("BETTER_AUTH_URL", "");
      vi.stubEnv("RENDER_EXTERNAL_URL", "https://rendo.onrender.example");
      expect(visit("?view=day").cookies.get("agendaView")?.secure).toBe(true);
    });

    it("pas Secure en HTTP, même en production (site construit des e2e : WebKit refuserait le cookie)", () => {
      vi.stubEnv("AGENDA_VIEWS_VISIBLE", "true");
      vi.stubEnv("NODE_ENV", "production");
      vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3100");
      expect(visit("?view=day").cookies.get("agendaView")?.secure).toBeFalsy();
    });
  });
});

// BUG-060 : avec JavaScript, le choix est retenu par cette requête, sans relire la page.
describe("choix retenu avec JavaScript (POST)", () => {
  it("retient l'affichage, avec les mêmes options que sans JavaScript, et répond sans contenu", () => {
    vi.stubEnv("AGENDA_VIEWS_VISIBLE", "true");
    // Horloge arrêtée : l'échéance du cookie, à la milliseconde, est la même pour les deux appels.
    vi.useFakeTimers({ toFake: ["Date"] });
    const response = remember("?view=month");
    expect(response.status).toBe(204);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.cookies.get("agendaView")).toEqual(visit("?view=month").cookies.get("agendaView"));
  });

  it.each([
    ["interrupteur éteint", "false", "?view=week"],
    ["affichage inconnu", "true", "?view=year"],
    ["affichage absent", "true", ""],
  ])("%s : aucun cookie", (_, visible, query) => {
    vi.stubEnv("AGENDA_VIEWS_VISIBLE", visible);
    const response = remember(query);
    expect(response.status).toBe(204);
    expect(response.headers.get("set-cookie")).toBeNull();
  });
});
