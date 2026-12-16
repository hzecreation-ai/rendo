import { describe, expect, it } from "vitest";
import { initialsOf } from "./initials";

describe("initialsOf (pastille du professionnel, maquette C1)", () => {
  it("première lettre des deux premiers mots, en capitales", () => {
    expect(initialsOf("Nadia Tazi")).toBe("NT");
    expect(initialsOf("salma idrissi el alaoui")).toBe("SI");
    expect(initialsOf("Fatima-Zahra Bennani")).toBe("FB");
    expect(initialsOf("élodie martin")).toBe("ÉM");
  });

  it("un seul mot : une seule lettre", () => {
    expect(initialsOf("Karim")).toBe("K");
    expect(initialsOf("سلمى")).toBe("س");
  });

  it("en arabe : deux lettres séparées d'une espace", () => {
    expect(initialsOf("نادية التازي")).toBe("ن ا");
    expect(initialsOf("ياسمين التازي")).toBe("ي ا");
  });

  it("saute les mots sans lettre et les espaces en trop", () => {
    expect(initialsOf("  - Omar   2 Benjelloun ")).toBe("OB");
    expect(initialsOf("(Dr) Amine")).toBe("DA");
    expect(initialsOf("123")).toBe("");
  });

  it("nom mêlant les deux alphabets : lettres collées, sans espace", () => {
    expect(initialsOf("Coach كريم")).toBe("Cك");
  });
});
