import { isAssignableSlug } from "@rdv/domain";
import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Ticket 009, CA4 : aucun lien de professionnel ne peut prendre l'adresse d'une page du site. Chaque adresse de
 * premier niveau (`/pro`, `/rdv`, `/robots.txt`, `/opengraph-image`…) est soit refusée par la forme d'un lien, soit
 * dans la liste des mots réservés de `@rdv/domain` (seule liste du projet). Une page ajoutée sans compléter la
 * liste fait échouer ce test.
 */
const APP_DIR = path.join(import.meta.dirname, "app");

/** Fichiers de Next.js qui deviennent une adresse (`opengraph-image.tsx` → `/opengraph-image`). */
const METADATA_ROUTE_FILE =
  /^(opengraph-image|twitter-image|icon|apple-icon|favicon|manifest|sitemap|robots)\./;

/** Adresses de premier niveau : dossiers et fichiers d'adresse, en traversant les groupes `(…)`. */
function topLevelSegments(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      if (/^\(.*\)$/.test(entry.name)) return topLevelSegments(path.join(directory, entry.name));
      // `[slug]` est le lien lui-même ; `_dossier` est privé (pas une adresse).
      if (entry.name.startsWith("[") || entry.name.startsWith("_")) return [];
      return [entry.name];
    }
    const match = METADATA_ROUTE_FILE.exec(entry.name);
    if (!match) return [];
    return entry.name.startsWith("favicon") ? [entry.name] : [match[1] ?? entry.name];
  });
}

describe("mots réservés et pages du site (ticket 009, CA4)", () => {
  it("trouve bien les pages de premier niveau", () => {
    expect(topLevelSegments(APP_DIR)).toEqual(expect.arrayContaining(["pro", "rdv", "visio", "api", "ar"]));
  });

  it("aucune adresse de premier niveau ne peut devenir un lien de professionnel", () => {
    const assignable = topLevelSegments(APP_DIR).filter(isAssignableSlug);
    expect(assignable).toEqual([]);
  });
});
