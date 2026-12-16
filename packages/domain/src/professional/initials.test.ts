import { describe, expect, it } from "vitest";
import { initialsOf } from "./initials";

describe("initialsOf (pastille du professionnel : P2, C1, C2, aperçu du lien ; S-039, BUG-006)", () => {
  // Tableau d'exemples de l'avis PO du 2026-12-16 (docs/revues/2026-12-16-initiales-nom-arabe-po.md).
  it.each([
    ["نادية التازي", "ن ت"],
    ["ياسمين العلوي", "ي ع"],
    ["عبد الله بنعلي", "ع ب"],
    ["عبد الرحيم", "ع"],
    ["سلمى", "س"],
    ["فاطمة الزهراء بناني", "ف ز"],
    ["Nadia Tazi", "NT"],
    ["Salma El Idrissi", "SE"],
    ["Ahmed Ait Benhaddou", "AA"],
    ["Fatima-Zahra Bennani", "FB"],
    ["Coach كريم", "C ك"],
    ["Studio 2", "S"],
  ])("exemple de l'avis PO : « %s » → « %s »", (displayName, expected) => {
    expect(initialsOf(displayName)).toBe(expected);
  });

  it("première lettre des deux premiers mots, en capitales", () => {
    expect(initialsOf("salma idrissi el alaoui")).toBe("SI");
    expect(initialsOf("élodie martin")).toBe("ÉM");
    expect(initialsOf("Karim")).toBe("K");
  });

  it("arabe : l'article collé « ال » est sauté, sur l'un ou l'autre mot", () => {
    expect(initialsOf("ياسمين التازي")).toBe("ي ت");
    expect(initialsOf("التازي نادية")).toBe("ت ن");
    expect(initialsOf("نادية سلمي")).toBe("ن س");
  });

  it("arabe : « ال » seul ou sans lettre après n'est pas un article", () => {
    expect(initialsOf("نادية ال")).toBe("ن ا");
  });

  it("arabe : l'allongement « ـ » n'est jamais une initiale", () => {
    expect(initialsOf("نادية الـتازي")).toBe("ن ت");
    expect(initialsOf("نـادية التازي")).toBe("ن ت");
    expect(initialsOf("ـ نادية")).toBe("ن");
    expect(initialsOf("ـ")).toBe("");
  });

  it("arabe : les lettres sont prises telles qu'écrites", () => {
    expect(initialsOf("أحمد")).toBe("أ");
  });

  it("« عبد » seul ou en dernier mot reste un nom", () => {
    expect(initialsOf("عبد")).toBe("ع");
    expect(initialsOf("كريم عبد")).toBe("ك ع");
    expect(initialsOf("Karim عبد الله")).toBe("K ع");
  });

  it("aucune particule latine n'est sautée", () => {
    expect(initialsOf("Omar Ben Ali")).toBe("OB");
    expect(initialsOf("Abdel Karim")).toBe("AK");
  });

  it("saute les mots sans lettre, les chiffres, les emojis et les espaces en trop", () => {
    expect(initialsOf("  - Omar   2 Benjelloun ")).toBe("OB");
    expect(initialsOf("(Dr) Amine")).toBe("DA");
    expect(initialsOf("🌟 Sara")).toBe("S");
    expect(initialsOf("2Pac Shakur")).toBe("PS");
    expect(initialsOf("123")).toBe("");
    expect(initialsOf("🌟")).toBe("");
    expect(initialsOf("")).toBe("");
  });

  it("une lettre arabe sépare toujours les deux initiales d'une espace", () => {
    expect(initialsOf("Nadia التازي")).toBe("N ت");
    expect(initialsOf("coach كريم")).toBe("C ك");
  });

  it("un autre alphabet : lettres collées, en capitales", () => {
    expect(initialsOf("Анна Петрова")).toBe("АП");
  });
});
