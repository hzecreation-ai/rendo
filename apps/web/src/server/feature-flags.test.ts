import { type MockInstance, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_IS_VIDEO_VISIBLE } from "@rdv/domain";
import {
  AGENDA_VIEWS_VISIBLE_DEFAULT,
  REMINDERS_VISIBLE_DEFAULT,
  STAGING_MANAGE_LINK_VISIBLE_DEFAULT,
  VIDEO_VISIBLE_DEFAULT,
  areAgendaViewsVisible,
  areRemindersVisible,
  isStagingManageLinkEnabled,
  isClientAccountVisible,
  isProWhatsAppLoginVisible,
  isVideoVisible,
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

// Fiche 022 (« Comment la fonction reste cachée ») ; ticket 022-c : écran C5 et route d'entrée cachés par défaut.
describe("interrupteur VIDEO_VISIBLE", () => {
  it("éteint par défaut, comme le choix du modèle de rappel", () => {
    expect(VIDEO_VISIBLE_DEFAULT).toBe(false);
    expect(VIDEO_VISIBLE_DEFAULT).toBe(DEFAULT_IS_VIDEO_VISIBLE);
    expect(isVideoVisible({})).toBe(false);
  });

  it("« true » l'allume, « false » l'éteint", () => {
    expect(isVideoVisible({ VIDEO_VISIBLE: "true" })).toBe(true);
    expect(isVideoVisible({ VIDEO_VISIBLE: "false" })).toBe(false);
  });

  it("ne lit pas LIVEKIT_MODE", () => {
    expect(isVideoVisible({ LIVEKIT_MODE: "real" })).toBe(false);
  });

  it.each(["", "1", "TRUE", "oui"])("« %s » : valeur par défaut", (value) => {
    expect(isVideoVisible({ VIDEO_VISIBLE: value })).toBe(VIDEO_VISIBLE_DEFAULT);
  });
});

// Ticket 044 (décision 49) : lien de C3 vers C4, en recette seulement ; jamais sur `main` ni sur rendo.ma.
describe("interrupteur STAGING_MANAGE_LINK_VISIBLE", () => {
  const ON = { STAGING_MANAGE_LINK_VISIBLE: "true" } as const;
  const RENDER_DEVELOP = { RENDER: "true", RENDER_GIT_BRANCH: "develop" } as const;

  /** Nouvelle copie du module : le « une seule fois par processus » repart de zéro. */
  async function freshFlags() {
    vi.resetModules();
    return import("./feature-flags");
  }

  let errorSpy: MockInstance<typeof console.error>;
  beforeEach(() => {
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => {
    errorSpy.mockRestore();
  });

  it("éteint par défaut (variable absente)", () => {
    expect(STAGING_MANAGE_LINK_VISIBLE_DEFAULT).toBe(false);
    expect(isStagingManageLinkEnabled({})).toBe(false);
  });

  it.each(["false", "TRUE", "1", "", "oui", " true"])("« %s » : éteint (lecture stricte)", (value) => {
    expect(isStagingManageLinkEnabled({ STAGING_MANAGE_LINK_VISIBLE: value })).toBe(false);
  });

  it("« true » hors Render, sans SITE_URL (poste local, CI) : allumé", () => {
    expect(isStagingManageLinkEnabled(ON)).toBe(true);
  });

  it("« true » sur Render, branche develop, adresse en .onrender.com : allumé", () => {
    expect(
      isStagingManageLinkEnabled({
        ...ON,
        ...RENDER_DEVELOP,
        SITE_URL: "https://rendo-recette.onrender.com",
        BETTER_AUTH_URL: "https://rendo-recette.onrender.com",
      }),
    ).toBe(true);
  });

  it("« true » sur Render, branche main ou branche absente : éteint", () => {
    expect(isStagingManageLinkEnabled({ ...ON, RENDER: "true", RENDER_GIT_BRANCH: "main" })).toBe(false);
    expect(isStagingManageLinkEnabled({ ...ON, RENDER: "true" })).toBe(false);
  });

  it.each(["https://rendo.ma", "https://www.rendo.ma/", "https://RENDO.ma/nadia"])(
    "« true » avec %s (même hors Render, même sur develop) : éteint",
    (url) => {
      expect(isStagingManageLinkEnabled({ ...ON, SITE_URL: url })).toBe(false);
      expect(isStagingManageLinkEnabled({ ...ON, BETTER_AUTH_URL: url })).toBe(false);
      expect(isStagingManageLinkEnabled({ ...ON, ...RENDER_DEVELOP, SITE_URL: url })).toBe(false);
      expect(isStagingManageLinkEnabled({ ...ON, ...RENDER_DEVELOP, BETTER_AUTH_URL: url })).toBe(false);
    },
  );

  // Revue + QA (17/12/2026) : cas limites de l'adresse (port, majuscules, point final, chemin).
  it.each([
    "https://rendo.ma:443",
    "https://www.rendo.ma:8443/pro",
    "http://RENDO.MA./",
    "https://WWW.Rendo.Ma",
    "https://rendo.ma/?x=onrender.com",
  ])("« true » avec %s : éteint (port, casse, point final ignorés)", (url) => {
    expect(isStagingManageLinkEnabled({ ...ON, SITE_URL: url })).toBe(false);
    expect(isStagingManageLinkEnabled({ ...ON, BETTER_AUTH_URL: url })).toBe(false);
  });

  it("une seule des deux adresses sur rendo.ma suffit à éteindre, l'autre en .onrender.com", () => {
    expect(
      isStagingManageLinkEnabled({
        ...ON,
        ...RENDER_DEVELOP,
        SITE_URL: "https://rendo-recette.onrender.com",
        BETTER_AUTH_URL: "https://rendo.ma",
      }),
    ).toBe(false);
  });

  it("sur Render, la branche doit être exactement develop (casse, espaces, autre branche)", () => {
    for (const branch of ["Develop", "develop ", "", "feature/044-essai-visio-recette", "release/1.0"]) {
      expect(isStagingManageLinkEnabled({ ...ON, RENDER: "true", RENDER_GIT_BRANCH: branch })).toBe(false);
    }
  });

  it("hors Render (RENDER absent), la branche n'est pas lue", () => {
    expect(isStagingManageLinkEnabled({ ...ON, RENDER_GIT_BRANCH: "main" })).toBe(true);
  });

  it("un autre domaine qui contient rendo.ma n'est pas le domaine du produit", () => {
    expect(isStagingManageLinkEnabled({ ...ON, SITE_URL: "https://recette.rendo.ma.example.com" })).toBe(
      true,
    );
  });

  it("refus : une seule erreur par processus dans le journal, sans la valeur des variables", async () => {
    const flags = await freshFlags();
    const production = {
      ...ON,
      RENDER: "true",
      RENDER_GIT_BRANCH: "main",
      SITE_URL: "https://rendo.ma",
      BETTER_AUTH_URL: "https://rendo.ma",
    };
    expect(flags.isStagingManageLinkEnabled(production)).toBe(false);
    expect(flags.isStagingManageLinkEnabled(production)).toBe(false);
    expect(flags.isStagingManageLinkEnabled({ ...ON, RENDER: "true", RENDER_GIT_BRANCH: "main" })).toBe(
      false,
    );
    expect(errorSpy).toHaveBeenCalledTimes(1);
    const logged = JSON.stringify(errorSpy.mock.calls);
    expect(logged).toContain("STAGING_MANAGE_LINK_VISIBLE ignoré");
    expect(logged).not.toContain("https://");
    expect(logged).not.toContain('"main"');
    expect(logged).not.toContain("rendo.ma");
  });

  it("éteint ou autorisé : rien dans le journal", async () => {
    const flags = await freshFlags();
    flags.isStagingManageLinkEnabled({});
    flags.isStagingManageLinkEnabled({ ...ON, ...RENDER_DEVELOP });
    flags.isStagingManageLinkEnabled({ STAGING_MANAGE_LINK_VISIBLE: "false", SITE_URL: "https://rendo.ma" });
    expect(errorSpy).not.toHaveBeenCalled();
  });
});

describe("interrupteur CLIENT_ACCOUNT_VISIBLE (fiche 027)", () => {
  it("éteint par défaut, et pour toute valeur illisible", () => {
    expect(isClientAccountVisible({})).toBe(false);
    expect(isClientAccountVisible({ CLIENT_ACCOUNT_VISIBLE: "oui" })).toBe(false);
    expect(isClientAccountVisible({ CLIENT_ACCOUNT_VISIBLE: "false" })).toBe(false);
  });

  it("allumé seulement par « true »", () => {
    expect(isClientAccountVisible({ CLIENT_ACCOUNT_VISIBLE: "true" })).toBe(true);
  });
});

describe("interrupteur PRO_WHATSAPP_LOGIN_VISIBLE (fiche 040, ticket 040-a, CA1)", () => {
  it("éteint par défaut, et pour toute valeur illisible", () => {
    expect(isProWhatsAppLoginVisible({})).toBe(false);
    expect(isProWhatsAppLoginVisible({ PRO_WHATSAPP_LOGIN_VISIBLE: "1" })).toBe(false);
    expect(isProWhatsAppLoginVisible({ PRO_WHATSAPP_LOGIN_VISIBLE: "false" })).toBe(false);
  });

  it("allumé seulement par « true »", () => {
    expect(isProWhatsAppLoginVisible({ PRO_WHATSAPP_LOGIN_VISIBLE: "true" })).toBe(true);
  });
});
