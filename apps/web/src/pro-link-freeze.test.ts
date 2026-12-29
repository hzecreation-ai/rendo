import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Ticket 060 : un lien montré au professionnel ne change plus jamais. Garde-fou : dans son espace, tout écran qui
 * construit le lien (`bookingLinkOf`) prend le lien rendu par `freezeSlug()`, jamais celui lu par la garde
 * (`professional.slug`), qui suit encore le nom pendant la mise en route.
 */
const SPACE_DIR = path.join(import.meta.dirname, "app/(app)/pro");

interface SourceFile {
  file: string;
  source: string;
}

const codeFiles: SourceFile[] = readdirSync(SPACE_DIR, { recursive: true, encoding: "utf8" })
  .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
  .map((file) => ({
    file: file.replaceAll(path.sep, "/"),
    source: readFileSync(path.join(SPACE_DIR, file), "utf8"),
  }));

const showsLink = ({ source }: SourceFile) => /\bbookingLinkOf\(/.test(source);

/** Le lien vient de `freezeSlug()` et rien d'autre ne lit `professional.slug` dans l'écran. */
const isFaulty = ({ source }: SourceFile) =>
  !/\.freezeSlug\(\)/.test(source) || /\bprofessional\??\.slug\b/.test(source);

describe("lien montré au professionnel : toujours figé (060)", () => {
  it("tout écran qui montre le lien le fige", () => {
    const faulty = codeFiles.filter(showsLink).filter(isFaulty);
    expect(faulty.map(({ file }) => file)).toEqual([]);
  });

  it("P4, P9 et P11 le montrent bien (le test ne passe pas à vide)", () => {
    expect(
      codeFiles
        .filter(showsLink)
        .map(({ file }) => file)
        .sort(),
    ).toEqual(["(espace)/lien/page.tsx", "(espace)/reglages/compte/page.tsx", "(espace)/reglages/page.tsx"]);
  });

  it("refuse le lien de la garde, seul ou à côté du lien figé", () => {
    const file = "x/page.tsx";
    expect(isFaulty({ file, source: "bookingLinkOf(origin, professional.slug)" })).toBe(true);
    expect(isFaulty({ file, source: "scope.freezeSlug(); bookingLinkOf(origin, professional.slug)" })).toBe(
      true,
    );
    expect(
      isFaulty({ file, source: "const slug = await scope.freezeSlug(); bookingLinkOf(origin, slug)" }),
    ).toBe(false);
  });
});
