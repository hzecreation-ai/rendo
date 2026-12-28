import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

// Revue + QA du ticket 059-p : les conditions de l'abonnement n'entrent dans le plan du site que si la page existe.
const SETTINGS = {
  SUBSCRIPTION_STARTS_ON: "2099-01-01",
  SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES: "100",
  SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES: "200",
  SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES: "300",
  SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES: "400",
  SUBSCRIPTION_INSTRUCTIONS_FR: "[consignes]",
  SUBSCRIPTION_INSTRUCTIONS_AR: "[consignes]",
};

async function listedPaths(settings: Partial<typeof SETTINGS>) {
  vi.stubEnv("SEARCH_INDEXING", "1");
  vi.stubEnv("SITE_URL", "https://site.example.invalid");
  for (const name of Object.keys(SETTINGS)) {
    vi.stubEnv(name, settings[name as keyof typeof SETTINGS] ?? "");
  }
  const xml = await GET().text();
  return [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => new URL(url ?? "").pathname);
}

describe("/sitemap.xml en production (ticket 059-p)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("abonnement réglé, date à venir : les conditions, jamais la variante de la page de présentation", async () => {
    expect(await listedPaths(SETTINGS)).toEqual([
      "/",
      "/ar",
      "/confidentialite",
      "/ar/confidentialite",
      "/conditions",
      "/ar/conditions",
    ]);
  });

  it("un réglage absent : aucune trace des conditions", async () => {
    expect(await listedPaths({ ...SETTINGS, SUBSCRIPTION_STARTS_ON: "" })).toEqual([
      "/",
      "/ar",
      "/confidentialite",
      "/ar/confidentialite",
    ]);
  });
});
