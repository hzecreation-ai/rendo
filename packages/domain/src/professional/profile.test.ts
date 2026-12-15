import { describe, expect, it } from "vitest";
import {
  DISPLAY_NAME_MAX_LENGTH,
  PROFESSION_MAX_LENGTH,
  checkDisplayName,
  checkProfession,
  getDisplayInitials,
  isProfileCounterShown,
  normalizeProfileText,
} from "./profile";

describe("nom affiché et métier (ticket 009, CA2 et CA3)", () => {
  it("retire les espaces autour, ramène les suites d'espaces à une seule, retire retours à la ligne et contrôles", () => {
    expect(normalizeProfileText("  Nadia   Tazi  ")).toBe("Nadia Tazi");
    expect(normalizeProfileText("Nadia\nTazi\r\n")).toBe("Nadia Tazi");
    expect(normalizeProfileText("Na\u0000dia\u0007")).toBe("Nadia");
    expect(normalizeProfileText(" \t ")).toBe("");
  });

  it("garde l'arabe, le latin, les tirets, les apostrophes et les emoji", () => {
    for (const text of ["نادية التازي", "Studio Atlas", "Aït-Ben O'Haddou", "Coach 🏋️‍♀️ Sara", "أستاذ 2"]) {
      expect(normalizeProfileText(text)).toBe(text);
    }
  });

  it("nom : vide → nameRequired ; 1 → nameTooShort ; 2 et 60 acceptés ; 61 → nameTooLong", () => {
    expect(checkDisplayName("")).toBe("nameRequired");
    expect(checkDisplayName(normalizeProfileText("    "))).toBe("nameRequired");
    expect(checkDisplayName("N")).toBe("nameTooShort");
    expect(checkDisplayName("Na")).toBeNull();
    expect(checkDisplayName("x".repeat(DISPLAY_NAME_MAX_LENGTH))).toBeNull();
    expect(checkDisplayName("x".repeat(DISPLAY_NAME_MAX_LENGTH + 1))).toBe("nameTooLong");
    expect(checkDisplayName("نادية")).toBeNull();
  });

  it("nom avec emoji : compté comme le navigateur (longueur JavaScript)", () => {
    const withEmoji = `${"x".repeat(DISPLAY_NAME_MAX_LENGTH - 2)}😀`;
    expect(withEmoji.length).toBe(DISPLAY_NAME_MAX_LENGTH);
    expect(checkDisplayName(withEmoji)).toBeNull();
    expect(checkDisplayName(`${withEmoji}x`)).toBe("nameTooLong");
  });

  it("métier : facultatif, 0 et 80 acceptés, 81 → professionTooLong", () => {
    expect(checkProfession("")).toBeNull();
    expect(checkProfession("x".repeat(PROFESSION_MAX_LENGTH))).toBeNull();
    expect(checkProfession("x".repeat(PROFESSION_MAX_LENGTH + 1))).toBe("professionTooLong");
  });

  it("compteur : à partir de 50 sur 60, de 70 sur 80", () => {
    expect(isProfileCounterShown(49, 60)).toBe(false);
    expect(isProfileCounterShown(50, 60)).toBe(true);
    expect(isProfileCounterShown(69, 80)).toBe(false);
    expect(isProfileCounterShown(70, 80)).toBe(true);
  });
});

describe("initiales de l'aperçu (maquette P2, partie 5)", () => {
  it("première lettre des deux premiers mots", () => {
    expect(getDisplayInitials("Nadia Tazi")).toBe("NT");
    expect(getDisplayInitials("nadia tazi benali")).toBe("NT");
    expect(getDisplayInitials("Karim")).toBe("K");
    expect(getDisplayInitials("Studio 2")).toBe("S2");
  });

  it("en arabe : lettres séparées, article « ال » sauté", () => {
    expect(getDisplayInitials("نادية التازي")).toBe("ن ت");
  });

  it("un emoji n'est jamais pris ; rien à prendre → chaîne vide", () => {
    expect(getDisplayInitials("🌟 Sara")).toBe("S");
    expect(getDisplayInitials("🌟")).toBe("");
    expect(getDisplayInitials("")).toBe("");
  });
});
