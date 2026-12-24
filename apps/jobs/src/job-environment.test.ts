import { afterEach, describe, expect, it, vi } from "vitest";
import { JOBS, runJob } from "./index";
import {
  MissingEnvironmentVariableError,
  MissingProductionMarkerError,
  ProductionJobConfigError,
  assertJobEnvironment,
} from "./job-environment";

// BUG-022 : la tâche planifiée vérifie `BETTER_AUTH_SECRET` au démarrage ; sans elle, rien ne tourne et le journal
// nomme la variable (jamais sa valeur).
describe("variables vérifiées au démarrage d'une tâche", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each([
    ["absente", {}],
    ["vide", { BETTER_AUTH_SECRET: "" }],
    ["faite d'espaces", { BETTER_AUTH_SECRET: "   " }],
  ])("BETTER_AUTH_SECRET %s : refus nommé qui cite la variable", (_label, environment) => {
    let caught: unknown;
    try {
      assertJobEnvironment("scheduled", environment);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(MissingEnvironmentVariableError);
    const error = caught as MissingEnvironmentVariableError;
    expect(error.name).toBe("MissingEnvironmentVariableError");
    expect(error.message).toContain("BETTER_AUTH_SECRET manque ou est vide");
    expect(error.variableNames).toEqual(["BETTER_AUTH_SECRET"]);
  });

  it("contre-épreuve : BETTER_AUTH_SECRET posée, la tâche démarre", () => {
    expect(() => assertJobEnvironment("scheduled", { BETTER_AUTH_SECRET: "valeur-de-test" })).not.toThrow();
  });

  it("NODE_ENV absent ou development ne dispense pas de la variable (pas de clé locale en silence)", () => {
    expect(() => assertJobEnvironment("scheduled", { NODE_ENV: "development" })).toThrow(
      MissingEnvironmentVariableError,
    );
  });

  it("les tâches lancées à la main sans effacement de compte n'exigent pas la variable", () => {
    expect(() => assertJobEnvironment("send-reminders", {})).not.toThrow();
    expect(() => assertJobEnvironment("daily-purge", {})).not.toThrow();
  });

  it("runJob('scheduled') sans la variable : refus avant tout travail du passage", async () => {
    vi.stubEnv("BETTER_AUTH_SECRET", "");
    const scheduled = vi.spyOn(JOBS, "scheduled").mockResolvedValue(undefined);
    await expect(runJob("scheduled")).rejects.toThrow(MissingEnvironmentVariableError);
    expect(scheduled).not.toHaveBeenCalled();
  });

  // QA : l'espion du test précédent est retiré par `afterEach` ; il ne fuit pas vers les tests suivants.
  it("après le test de runJob, JOBS.scheduled est de nouveau la vraie tâche", () => {
    expect(vi.isMockFunction(JOBS.scheduled)).toBe(false);
  });
});

// Ticket 028-a : valeurs factices et repérables.
describe("garde de production de la tâche planifiée (SEARCH_INDEXING=1)", () => {
  const production: Record<string, string | undefined> = {
    SEARCH_INDEXING: "1",
    BETTER_AUTH_SECRET: "VALEUR-auth",
    WHATSAPP_MODE: "real",
    WHATSAPP_TOKEN: "VALEUR-jeton",
    WHATSAPP_PHONE_NUMBER_ID: "VALEUR-numero",
    VIDEO_VISIBLE: "true",
  };

  function catchError(jobName: string, environment: Record<string, string | undefined>): unknown {
    try {
      assertJobEnvironment(jobName, environment);
      return null;
    } catch (error) {
      return error;
    }
  }

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("production complète : la tâche démarre", () => {
    expect(catchError("scheduled", production)).toBeNull();
    expect(catchError("scheduled", { ...production, WHATSAPP_MODE: " real " })).toBeNull();
  });

  it.each([
    ["WHATSAPP_MODE", [undefined, "", "fake"]],
    ["WHATSAPP_TOKEN", [undefined, "", "   "]],
    ["WHATSAPP_PHONE_NUMBER_ID", [undefined, "", "   "]],
    ["VIDEO_VISIBLE", [undefined, "false", " true "]],
  ])("%s absent, vide ou mal réglé : refus qui nomme le réglage", (name, values) => {
    for (const value of values) {
      const error = catchError("scheduled", { ...production, [name]: value });
      expect(error).toBeInstanceOf(ProductionJobConfigError);
      expect((error as ProductionJobConfigError).variableNames).toEqual([name]);
    }
  });

  it("BETTER_AUTH_SECRET seule absente : le refus du BUG-022, inchangé", () => {
    expect(catchError("scheduled", { ...production, BETTER_AUTH_SECRET: "" })).toBeInstanceOf(
      MissingEnvironmentVariableError,
    );
  });

  it("tous les réglages refusés sont cités d'un coup, sans aucune valeur", () => {
    const error = catchError("scheduled", {
      SEARCH_INDEXING: "1",
      WHATSAPP_MODE: "VALEUR-mode",
      VIDEO_VISIBLE: "VALEUR-visio",
    }) as ProductionJobConfigError;
    expect(error.variableNames).toEqual([
      "BETTER_AUTH_SECRET",
      "WHATSAPP_MODE",
      "WHATSAPP_TOKEN",
      "WHATSAPP_PHONE_NUMBER_ID",
      "VIDEO_VISIBLE",
    ]);
    for (const name of error.variableNames) expect(error.message).toContain(name);
    expect(error.message).not.toContain("VALEUR-");
  });

  it("l'envoi lancé à la main est contrôlé aussi ; la purge seule, non", () => {
    expect(catchError("send-reminders", { SEARCH_INDEXING: "1" })).toBeInstanceOf(ProductionJobConfigError);
    expect(catchError("daily-purge", { SEARCH_INDEXING: "1" })).toBeNull();
  });

  it("sans le marqueur, WhatsApp en faux ne bloque rien", () => {
    const staging = { ...production, SEARCH_INDEXING: undefined, WHATSAPP_MODE: "fake" };
    expect(catchError("scheduled", staging)).toBeNull();
  });

  // BUG-042 : même second contrôle que le site, pour la branche servie par Render.
  it("Render sert la branche main sans le marqueur : refus qui ne nomme que lui", () => {
    for (const marker of [undefined, "", "0", "true"]) {
      const environment = {
        ...production,
        SEARCH_INDEXING: marker,
        RENDER: "true",
        RENDER_GIT_BRANCH: "main",
      };
      for (const jobName of ["scheduled", "send-reminders"]) {
        const error = catchError(jobName, environment);
        expect(error).toBeInstanceOf(MissingProductionMarkerError);
        const { message } = error as Error;
        expect(message).toContain("SEARCH_INDEXING");
        expect(message).not.toMatch(/VALEUR-|WHATSAPP|VIDEO_VISIBLE|BETTER_AUTH/);
      }
    }
    expect(catchError("scheduled", { RENDER: "true", RENDER_GIT_BRANCH: "main" })).toBeInstanceOf(
      MissingProductionMarkerError,
    );
  });

  it.each([
    [
      "production complète sur Render, branche main",
      { ...production, RENDER: "true", RENDER_GIT_BRANCH: "main" },
    ],
    [
      "recette sur Render, branche develop",
      { BETTER_AUTH_SECRET: "VALEUR-auth", RENDER: "true", RENDER_GIT_BRANCH: "develop" },
    ],
    ["poste local", { BETTER_AUTH_SECRET: "VALEUR-auth" }],
    ["CI lancée sur main", { BETTER_AUTH_SECRET: "VALEUR-auth", CI: "true", GITHUB_REF_NAME: "main" }],
  ])("%s : la tâche démarre", (_label, environment) => {
    expect(catchError("scheduled", environment)).toBeNull();
  });

  it("runJob('scheduled') en production mal réglée : refus avant tout travail", async () => {
    for (const [name, value] of Object.entries({ ...production, WHATSAPP_MODE: "fake" })) {
      vi.stubEnv(name, value);
    }
    const scheduled = vi.spyOn(JOBS, "scheduled").mockResolvedValue(undefined);
    await expect(runJob("scheduled")).rejects.toThrow(ProductionJobConfigError);
    expect(scheduled).not.toHaveBeenCalled();
  });
});
