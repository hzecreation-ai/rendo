import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isAdminPath, PROFESSIONAL_SUBPAGES } from "./admin-address";

const SLUG_DIR = path.resolve(import.meta.dirname, "../app/(app)/[slug]");

/** Adresses des pages et des routes d'un dossier de `app/`, sans les groupes « (…) ». */
function routesUnder(directory: string, segments: string[] = []): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      const isGroup = /^\(.*\)$/.test(entry.name);
      return routesUnder(path.join(directory, entry.name), isGroup ? segments : [...segments, entry.name]);
    }
    return /^(page|route)\.(tsx?|jsx?|mdx?)$/.test(entry.name) ? [segments.join("/")] : [];
  });
}

describe("adresses de l'administration (059-k, CA6)", () => {
  it("chaque page sous le lien d'un professionnel est traitée par les réécritures", () => {
    // Une page de plus : l'ajouter à `PROFESSIONAL_SUBPAGES`, et à `HIDDEN_ADDRESSES` de `administration.spec.ts`. À
    // plus d'un niveau ou à nom variable, la réécriture est à revoir aussi.
    expect(routesUnder(SLUG_DIR).sort()).toEqual(["", ...PROFESSIONAL_SUBPAGES].sort());
  });

  it.each([
    ["/admin", true],
    ["/admin/", true],
    ["/admin/verification", true],
    ["/%61dmin", true],
    ["/%61dmin/verification", true],
    ["/admin%2Fverification", true],
    ["/admin/%", true],
    ["/administration", false],
    ["/Admin", false],
    ["/pro/admin", false],
    ["/%", false],
    ["/%E0%A4%A", false],
  ])("%s : %s", (pathname, expected) => {
    expect(isAdminPath(pathname)).toBe(expected);
  });
});
