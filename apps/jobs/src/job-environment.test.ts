import { afterEach, describe, expect, it, vi } from "vitest";
import { JOBS, runJob } from "./index";
import { MissingEnvironmentVariableError, assertJobEnvironment } from "./job-environment";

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
