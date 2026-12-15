import { describe, expect, it } from "vitest";
import { isWellFormedSlug, SLUG_MAX_LENGTH } from "./slug";

describe("forme d'un lien de professionnel (ticket 009, CA4 ; ticket 032-b)", () => {
  it("accepte lettres latines minuscules, chiffres et tirets", () => {
    for (const slug of ["demo-salma", "nadia", "prof-2", "a", "x".repeat(SLUG_MAX_LENGTH)]) {
      expect(isWellFormedSlug(slug), slug).toBe(true);
    }
  });

  it("refuse tout ce qui ne peut pas être un lien", () => {
    for (const text of [
      "",
      "favicon.ico",
      "robots.txt",
      "Demo-Salma",
      "-nadia",
      "nadia-",
      "na--dia",
      "nadia_tazi",
      "nadïa",
      "نادية",
      "na dia",
      "x".repeat(SLUG_MAX_LENGTH + 1),
    ]) {
      expect(isWellFormedSlug(text), text).toBe(false);
    }
  });
});
