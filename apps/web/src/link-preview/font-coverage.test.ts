import path from "node:path";
import { readFileSync } from "node:fs";
import { initialsOf, initialsScript } from "@rdv/domain";
import { describe, expect, it } from "vitest";
import { PREVIEW_IMAGE_PALETTES, type ProfessionalThemeSet } from "../styles/themes/preview-image-colors";
import { fontsCoverText, readFontCoverage } from "./font-coverage";
import { PREVIEW_FONT_DIRECTORY, PREVIEW_FONT_FAMILIES, previewFontFamily } from "./preview-fonts";

function font(fileName: string): { data: ArrayBuffer } {
  const file = readFileSync(path.join(PREVIEW_FONT_DIRECTORY, fileName));
  return { data: file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer };
}

// Ticket 017, revue + QA du 2026-12-16 : les lettres dessinables sont lues dans la table `cmap` de chaque police.
describe("lettres d'une police (table cmap)", () => {
  it("Cairo a le latin de base et l'arabe, pas l'amazigh latin ni « ڭ »", () => {
    const cairo = [font("Cairo-Regular.ttf"), font("Cairo-SemiBold.ttf")];
    expect(fontsCoverText(cairo, "NT rendo.ma")).toBe(true);
    expect(fontsCoverText(cairo, "ن ت")).toBe(true);
    expect(fontsCoverText(cairo, "Ɣ")).toBe(false);
    expect(fontsCoverText(cairo, "ڭ")).toBe(false);
  });

  it("IBM Plex Sans n'a pas l'arabe ; IBM Plex Sans Arabic l'a", () => {
    expect(fontsCoverText([font("IBMPlexSans-SemiBold.ttf")], "ن")).toBe(false);
    expect(fontsCoverText([font("IBMPlexSans-SemiBold.ttf")], "É")).toBe(true);
    expect(fontsCoverText([font("IBMPlexSansArabic-SemiBold.ttf")], "ن ت")).toBe(true);
  });

  it("une police illisible ou absente ne dessine rien", () => {
    expect(readFontCoverage(new ArrayBuffer(8))(65)).toBe(false);
    expect(fontsCoverText([], "A")).toBe(false);
  });
});

// BUG-006 : la nouvelle règle des initiales (S-039) ne doit pas faire tomber l'image sur l'image générique pour
// les noms de l'avis PO du 2026-12-16 : chaque initiale reste dans la police du thème qui la dessine.
describe("initiales de l'avis PO couvertes par la police de chaque thème (BUG-006)", () => {
  const names = [
    "نادية التازي",
    "ياسمين العلوي",
    "عبد الله بنعلي",
    "عبد الرحيم",
    "سلمى",
    "فاطمة الزهراء بناني",
    "Nadia Tazi",
    "Salma El Idrissi",
    "Ahmed Ait Benhaddou",
    "Fatima-Zahra Bennani",
    "Coach كريم",
    "Studio 2",
  ];
  for (const themeSet of Object.keys(PREVIEW_IMAGE_PALETTES) as ProfessionalThemeSet[]) {
    it(`${themeSet} : toutes les initiales et « rendo.ma » ont un dessin`, () => {
      for (const name of names) {
        const initials = initialsOf(name);
        const { semiBold, regular } =
          PREVIEW_FONT_FAMILIES[previewFontFamily(themeSet, initialsScript(initials))];
        expect(fontsCoverText([font(semiBold), font(regular)], `${initials}rendo.ma`), `« ${name} »`).toBe(
          true,
        );
      }
    });
  }
});
