import { describe, expect, it } from "vitest";
import { buildRobotsTxt, buildSitemapXml, isSearchIndexingEnabled, siteOrigin } from "./site";

// Ticket 033, CA6 : référencement de la page de présentation, en production seulement.
const PRODUCTION = { SITE_URL: "https://rendo.ma", SEARCH_INDEXING: "1" };

describe("siteOrigin", () => {
  it("prend l'adresse publique du site, sans chemin ni barre finale", () => {
    expect(siteOrigin({ SITE_URL: "https://rendo.ma/" })).toBe("https://rendo.ma");
    expect(siteOrigin({ SITE_URL: "https://rendo.ma/ar?x=1" })).toBe("https://rendo.ma");
  });

  it("prend sinon l'adresse donnée par Render, puis le poste local", () => {
    expect(siteOrigin({ RENDER_EXTERNAL_URL: "https://rendo-recette.onrender.com" })).toBe(
      "https://rendo-recette.onrender.com",
    );
    expect(siteOrigin({})).toBe("http://localhost:3000");
  });

  it("ignore une adresse mal écrite ou d'un autre protocole", () => {
    expect(siteOrigin({ SITE_URL: "rendo.ma", RENDER_EXTERNAL_URL: "https://r.onrender.com" })).toBe(
      "https://r.onrender.com",
    );
    expect(siteOrigin({ SITE_URL: "javascript:alert(1)" })).toBe("http://localhost:3000");
  });
});

describe("indexation", () => {
  it("n'est ouverte qu'avec SEARCH_INDEXING=1", () => {
    expect(isSearchIndexingEnabled(PRODUCTION)).toBe(true);
    expect(isSearchIndexingEnabled({})).toBe(false);
    expect(isSearchIndexingEnabled({ SEARCH_INDEXING: "true" })).toBe(false);
  });

  it("hors production : robots.txt interdit tout, pas de plan du site", () => {
    expect(buildRobotsTxt({ SITE_URL: "https://rendo.ma" })).toBe("User-agent: *\nDisallow: /\n");
    expect(buildSitemapXml({ SITE_URL: "https://rendo.ma" })).toBeNull();
  });

  it("en production : les pages privées sont interdites et le plan du site est annoncé", () => {
    const robots = buildRobotsTxt(PRODUCTION);
    for (const path of ["/pro$", "/pro/", "/rdv/", "/visio/", "/mes-rendez-vous$", "/langue", "/api/"]) {
      expect(robots).toContain(`Disallow: ${path}\n`);
    }
    expect(robots).not.toContain("Disallow: /\n");
    expect(robots).toContain("Sitemap: https://rendo.ma/sitemap.xml");
  });

  it("en production : le plan du site liste `/` et `/ar` avec leurs équivalents", () => {
    const sitemap = buildSitemapXml(PRODUCTION) ?? "";
    expect(sitemap).toContain("<loc>https://rendo.ma/</loc>");
    expect(sitemap).toContain("<loc>https://rendo.ma/ar</loc>");
    expect(sitemap).toContain('hreflang="ar" href="https://rendo.ma/ar"');
    expect(sitemap).toContain('hreflang="x-default" href="https://rendo.ma/"');
    expect(sitemap.match(/<url>/g)).toHaveLength(4);
  });

  it("en production : le plan du site liste aussi « Confidentialité » dans ses deux langues (ticket 037)", () => {
    const sitemap = buildSitemapXml(PRODUCTION) ?? "";
    expect(sitemap).toContain("<loc>https://rendo.ma/confidentialite</loc>");
    expect(sitemap).toContain("<loc>https://rendo.ma/ar/confidentialite</loc>");
    expect(sitemap).toContain('hreflang="ar" href="https://rendo.ma/ar/confidentialite"');
    expect(sitemap).toContain('hreflang="x-default" href="https://rendo.ma/confidentialite"');
  });

  it("pages publiées selon un réglage (ticket 059-p) : listées seulement si elles sont données", () => {
    const terms = { fr: "/conditions", ar: "/ar/conditions" };
    const sitemap = buildSitemapXml(PRODUCTION, [terms]) ?? "";
    expect(sitemap.match(/<url>/g)).toHaveLength(6);
    expect(sitemap).toContain("<loc>https://rendo.ma/conditions</loc>");
    expect(sitemap).toContain("<loc>https://rendo.ma/ar/conditions</loc>");
    expect(buildSitemapXml(PRODUCTION)).not.toContain("conditions");
    expect(buildSitemapXml({ SITE_URL: "https://rendo.ma" }, [terms])).toBeNull();
  });
});
