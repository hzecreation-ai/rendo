import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Revue + QA du BUG-013 : le relais lit le lien **de l'usage de la page** (C4 `MANAGE`, C5 `JOIN_VIDEO`), et
// seulement sur ces deux adresses, sans cookie de langue. La base est simulée : aucune connexion réelle.
const db = vi.hoisted(() => ({
  findAccessLinkAppointment: vi.fn(),
  getAppointmentLocale: vi.fn(),
  getSession: vi.fn(),
  findAdminAccount: vi.fn(),
}));

vi.mock("@rdv/db", () => ({
  getDb: () => ({}),
  hashAccessToken: (token: string) => `hash-${token}`,
  findAccessLinkAppointment: db.findAccessLinkAppointment,
  getAppointmentLocale: db.getAppointmentLocale,
}));
vi.mock("./auth/auth", () => ({ AUTH_COOKIE_PREFIX: "rdv" }));
vi.mock("./admin/admin-account", () => ({ findAdminAccount: db.findAdminAccount }));
vi.mock("./auth/server", () => ({ getAuth: () => ({ api: { getSession: db.getSession } }) }));

const { proxy, config } = await import("./proxy");

const TOKEN = "AbCdEfGhIjKlMnOpQrStUv";
const APPOINTMENT_ID = "0b7c1b8e-2f4d-4c8a-9d6e-3a5f7e9b1c2d";

/**
 * En-tête que la page recevra : Next le transmet par `x-middleware-request-<nom>` sur la réponse du relais
 * (convention publique de `NextResponse.next({ request: { headers } })`).
 */
function forwardedLocale(response: Response): string | null {
  return response.headers.get("x-middleware-request-x-appointment-locale");
}

function request(path: string, init: { cookie?: string; forgedLocale?: string } = {}) {
  const headers = new Headers({ "accept-language": "fr-FR" });
  if (init.cookie) headers.set("cookie", init.cookie);
  if (init.forgedLocale) headers.set("x-appointment-locale", init.forgedLocale);
  return new NextRequest(`https://rendo.test${path}`, { headers });
}

describe("relais : langue du rendez-vous selon l'usage du lien (BUG-013)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    db.findAccessLinkAppointment.mockImplementation(async (_db, _hash, purpose: string) =>
      purpose === "JOIN_VIDEO" ? { appointmentId: APPOINTMENT_ID } : null,
    );
    db.getAppointmentLocale.mockResolvedValue("ar");
  });

  it("C5 sans cookie : lien `JOIN_VIDEO` lu, la page reçoit l'arabe", async () => {
    const response = await proxy(request(`/visio/${TOKEN}`));
    expect(db.findAccessLinkAppointment).toHaveBeenCalledWith(
      expect.anything(),
      `hash-${TOKEN}`,
      "JOIN_VIDEO",
      expect.any(Date),
    );
    expect(forwardedLocale(response)).toBe("ar");
  });

  it("C4 : c'est un lien `MANAGE` qui est cherché ; un jeton de visio n'y change pas la langue", async () => {
    const response = await proxy(request(`/rdv/${TOKEN}`));
    expect(db.findAccessLinkAppointment).toHaveBeenCalledWith(
      expect.anything(),
      `hash-${TOKEN}`,
      "MANAGE",
      expect.any(Date),
    );
    expect(db.getAppointmentLocale).not.toHaveBeenCalled();
    expect(forwardedLocale(response)).toBeNull();
  });

  it("C5 avec un cookie de langue : aucune lecture en base, l'en-tête forgé est effacé", async () => {
    const response = await proxy(
      request(`/visio/${TOKEN}`, { cookie: "NEXT_LOCALE=fr", forgedLocale: "ar" }),
    );
    expect(db.findAccessLinkAppointment).not.toHaveBeenCalled();
    expect(forwardedLocale(response)).toBeNull();
  });

  it("C5, lien inconnu ou expiré : l'en-tête forgé est effacé, rien n'est posé", async () => {
    db.findAccessLinkAppointment.mockResolvedValue(null);
    const response = await proxy(request(`/visio/${TOKEN}`, { forgedLocale: "ar" }));
    expect(db.getAppointmentLocale).not.toHaveBeenCalled();
    expect(forwardedLocale(response)).toBeNull();
  });

  it.each(["/pro", "/pro/rendez-vous/abc/visio", `/visio/${TOKEN}/autre`])(
    "%s : aucune lecture de lien en base",
    async (path) => {
      await proxy(request(path));
      expect(db.findAccessLinkAppointment).not.toHaveBeenCalled();
    },
  );
});

describe("adresses où passe le relais (`config.matcher`)", () => {
  it.each([
    [`/visio/${TOKEN}`, true],
    [`/rdv/${TOKEN}`, true],
    ["/pro/agenda", true],
    // Ticket 027-a, CA7 : session glissante du client aussi.
    ["/connexion", true],
    ["/mes-rendez-vous", true],
    [`/mes-rendez-vous/${TOKEN}`, true],
    ["/admin", true],
    ["/admin/verification", true],
    ["/administration", false],
    // Ticket 059-p : page de présentation et sa variante ; pas la page des conditions.
    ["/", true],
    ["/ar", true],
    ["/conditions/presentation", true],
    ["/ar/conditions/presentation", true],
    ["/conditions", false],
    ["/ar/conditions", false],
    ["/connexion-faux", false],
    ["/demo-salma", false],
    ["/api/visio/entree", false],
  ])("%s : %s", async (path, expected) => {
    expect(unstable_doesMiddlewareMatch({ config, url: path })).toBe(expected);
  });
});

describe("relais : adresse demandée d'une page de l'espace (ticket 040-a, CA5)", () => {
  const forwardedPath = (response: Response) =>
    response.headers.get("x-middleware-request-x-rdv-pro-request-path");

  beforeEach(() => {
    vi.clearAllMocks();
    db.getSession.mockResolvedValue({ headers: new Headers() });
  });

  it("page /pro/… avec ou sans session : l'adresse (et ses paramètres) est passée à la page", async () => {
    expect(forwardedPath(await proxy(request("/pro/clients?page=2")))).toBe("/pro/clients?page=2");
    const withSession = await proxy(request("/pro/reglages", { cookie: "rdv.session_token=abc" }));
    expect(forwardedPath(withSession)).toBe("/pro/reglages");
  });

  it("une valeur forgée par le navigateur est remplacée", async () => {
    const forged = new NextRequest("https://rendo.test/pro/lien", {
      headers: { "x-rdv-pro-request-path": "/pro/autre" },
    });
    expect(forwardedPath(await proxy(forged))).toBe("/pro/lien");
  });

  it("BUG-058 : la méthode est toujours celle de la requête, même forgée, avec ou sans session", async () => {
    const methodSeenByPage = async (method: string, path: string, cookie = "") => {
      const headers = { "x-rdv-pro-request-method": method === "POST" ? "GET" : "POST", cookie };
      const response = await proxy(new NextRequest(`https://rendo.test${path}`, { method, headers }));
      return response.headers.get("x-middleware-request-x-rdv-pro-request-method");
    };
    for (const path of [
      "/pro",
      "/pro/profil",
      "/pro/profil?retour=%2Fpro%2Fclients",
      "/pro/reglages/compte",
    ]) {
      expect(await methodSeenByPage("GET", path)).toBe("GET");
      expect(await methodSeenByPage("GET", path, "rdv.session_token=abc")).toBe("GET");
      expect(await methodSeenByPage("POST", path, "rdv.session_token=abc")).toBe("POST");
    }
    // Session illisible (panne) : écrasée aussi.
    db.getSession.mockRejectedValue(new Error("panne"));
    expect(await methodSeenByPage("GET", "/pro/profil", "rdv.session_token=abc")).toBe("GET");
  });

  it("hors de l'espace du professionnel : rien n'est passé", async () => {
    expect(forwardedPath(await proxy(request("/connexion")))).toBeNull();
  });
});

describe("relais : administration cachée (ticket 059-k, CA6)", () => {
  const COOKIE = "rdv.session_token=abc";
  const seenByPage = (response: Response) => ({
    hidden: response.headers.get("x-middleware-request-x-rdv-admin-hidden"),
    locale: response.headers.get("x-middleware-request-x-rdv-admin-locale"),
  });
  const HIDDEN = { hidden: "1", locale: null };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("ADMIN_EMAIL", "chef@example.com");
    db.getSession.mockResolvedValue({ headers: new Headers({ "set-cookie": "rdv.session_token=neuf" }) });
    db.findAdminAccount.mockResolvedValue(null);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("visiteur sans session : cachée, sans rien lire", async () => {
    expect(seenByPage(await proxy(request("/admin")))).toEqual(HIDDEN);
    expect(db.findAdminAccount).not.toHaveBeenCalled();
  });

  it("autre personne connectée : cachée, session ni prolongée ni réécrite", async () => {
    const response = await proxy(request("/admin/verification", { cookie: COOKIE }));
    expect(seenByPage(response)).toEqual(HIDDEN);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(db.getSession).not.toHaveBeenCalled();
  });

  it("ADMIN_EMAIL absent : cachée, sans rien lire, même pour qui serait l'administrateur", async () => {
    vi.stubEnv("ADMIN_EMAIL", "");
    db.findAdminAccount.mockResolvedValue({ userId: "u" });
    expect(seenByPage(await proxy(request("/admin", { cookie: COOKIE })))).toEqual(HIDDEN);
    expect(db.findAdminAccount).not.toHaveBeenCalled();
  });

  it("administrateur : pas cachée, en français, session glissante ; un en-tête forgé est retiré", async () => {
    db.findAdminAccount.mockResolvedValue({ userId: "u" });
    const forged = new NextRequest("https://rendo.test/admin", {
      headers: { cookie: COOKIE, "x-rdv-admin-hidden": "1" },
    });
    const response = await proxy(forged);
    expect(seenByPage(response)).toEqual({ hidden: null, locale: "fr" });
    expect(response.headers.get("set-cookie")).toBe("rdv.session_token=neuf");
  });

  it("panne : cachée, une ligne au journal sans le texte de l'erreur", async () => {
    const journal = vi.spyOn(console, "error").mockImplementation(() => {});
    db.findAdminAccount.mockRejectedValue(new Error("adresse chef@example.com"));
    expect(seenByPage(await proxy(request("/admin", { cookie: COOKIE })))).toEqual(HIDDEN);
    expect(journal).toHaveBeenCalledOnce();
    expect(JSON.stringify(journal.mock.calls)).not.toContain("chef@");
    journal.mockRestore();
  });
});

describe("relais : lien vers les conditions au pied de la page de présentation (ticket 059-p, CA4)", () => {
  const SETTINGS = {
    SUBSCRIPTION_STARTS_ON: "2099-01-01",
    SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES: "100",
    SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES: "200",
    SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES: "300",
    SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES: "400",
    SUBSCRIPTION_INSTRUCTIONS_FR: "[consignes]",
    SUBSCRIPTION_INSTRUCTIONS_AR: "[consignes]",
  };
  const servedPath = (response: Response) => {
    const url = response.headers.get("x-middleware-rewrite");
    return url === null ? null : new URL(url).pathname;
  };
  const PAGES = [
    ["/", "/conditions/presentation"],
    ["/ar", "/ar/conditions/presentation"],
  ] as const;

  beforeEach(() => {
    vi.clearAllMocks();
    for (const [name, value] of Object.entries(SETTINGS)) vi.stubEnv(name, value);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each(PAGES)(
    "%s, réglages complets et date à venir : la variante avec le lien, sans base",
    async (path, variant) => {
      expect(servedPath(await proxy(request(path, { cookie: "rdv.session_token=abc" })))).toBe(variant);
      expect(db.getSession).not.toHaveBeenCalled();
    },
  );

  it.each(PAGES)("%s, un seul réglage absent : la page d'origine", async (path) => {
    vi.stubEnv("SUBSCRIPTION_INSTRUCTIONS_AR", "");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(servedPath(await proxy(request(path)))).toBeNull();
    vi.restoreAllMocks();
  });

  it.each(PAGES)("%s : la variante demandée directement renvoie à la page", async (path, variant) => {
    const response = await proxy(request(variant));
    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location") ?? "").pathname).toBe(path);
  });
});
