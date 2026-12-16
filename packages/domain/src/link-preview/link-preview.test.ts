import { describe, expect, it } from "vitest";
import { initialsOf } from "../professional/initials";
import { areInitialsRightToLeft, initialsCells, initialsScript, previewProfession } from "./link-preview";

describe("métier dans la phrase de l'aperçu (ticket 017, CA1)", () => {
  it("garde le métier tel qu'il est écrit", () => {
    expect(previewProfession("Professeure de mathématiques")).toBe("Professeure de mathématiques");
    expect(previewProfession("مستشارة في التوجيه الدراسي")).toBe("مستشارة في التوجيه الدراسي");
  });

  it("sans métier : rien, pour une phrase sans point ni espace en tête", () => {
    expect(previewProfession("")).toBeNull();
    expect(previewProfession("   ")).toBeNull();
    expect(previewProfession(" . ")).toBeNull();
  });

  it("un métier qui finit déjà par un point n'en reçoit pas un second", () => {
    expect(previewProfession("Coach sportif.")).toBe("Coach sportif");
    expect(previewProfession("Coach sportif...  ")).toBe("Coach sportif");
  });
});

describe("écriture des initiales de l'image (ticket 017, CA2 bis)", () => {
  it("reconnaît les initiales latines, arabes, absentes ou d'un autre alphabet", () => {
    expect(initialsScript(initialsOf("Nadia Tazi"))).toBe("latin");
    expect(initialsScript(initialsOf("Élodie"))).toBe("latin");
    expect(initialsScript(initialsOf("نادية التازي"))).toBe("arabic");
    expect(initialsScript(initialsOf("Nadia التازي"))).toBe("arabic");
    expect(initialsScript(initialsOf("- 2"))).toBe("none");
    expect(initialsScript(initialsOf("Анна Петрова"))).toBe("other");
  });

  it("une case par initiale arabe, dans l'ordre de lecture ; une seule case en latin", () => {
    // Nom sans article « ال » : la règle de l'article (S-039, BUG-006) ne change pas ce résultat.
    expect(initialsCells(initialsOf("نادية سلمي"))).toEqual(["ن", "س"]);
    expect(initialsCells(initialsOf("نادية"))).toEqual(["ن"]);
    expect(initialsCells(initialsOf("Nadia Tazi"))).toEqual(["NT"]);
    // BUG-006 : article « ال » sauté, et une case par initiale dès qu'une est arabe.
    expect(initialsCells(initialsOf("نادية التازي"))).toEqual(["ن", "ت"]);
    expect(initialsCells(initialsOf("Coach كريم"))).toEqual(["C", "ك"]);
    expect(initialsCells("")).toEqual([]);
  });
});

// BUG-006, revue + QA : la pastille HTML (`dir="auto"`) et l'image suivent le sens de la première initiale.
describe("sens des initiales (pastille et image)", () => {
  it("de droite à gauche si la première initiale est arabe, de gauche à droite sinon", () => {
    expect(areInitialsRightToLeft(initialsOf("نادية التازي"))).toBe(true);
    expect(areInitialsRightToLeft(initialsOf("كريم Coach"))).toBe(true);
    expect(areInitialsRightToLeft(initialsOf("Coach كريم"))).toBe(false);
    expect(areInitialsRightToLeft(initialsOf("Nadia Tazi"))).toBe(false);
    expect(areInitialsRightToLeft("")).toBe(false);
  });
});
