import { describe, expect, it } from "vitest";
import { matchesProfessionalSearch } from "./professional-search";

const YOUSSEF = { name: "Youssef Chraïbi", email: "Contact.YC@example.com", phoneE164: "+212612345678" };
const SALMA = { name: "سَلمى أمثال", email: "salma@example.com", phoneE164: null };

describe("recherche d'un professionnel (CA3)", () => {
  it.each([
    "",
    "   ",
    "chraibi",
    "CHRAÏBI",
    "  youssef   chr ",
    "ssef",
    "contact.yc",
    "YC@EXAMPLE",
    "0612345678",
    "06 12 34 56 78",
    "06.12-34",
    "+212 6 12 34 56 78",
    "+212 06 12",
    "00212 612",
    "212612345678",
    "612345678",
    "45 67",
    "٠٦١٢٣٤",
    "\u200E+212\u00A0612",
  ])("« %s » trouve", (typed) => {
    expect(matchesProfessionalSearch(YOUSSEF, typed)).toBe(true);
  });

  it.each(["karim", "0712", "+212 7", "+33 6", "06 13", "0600000099", "06 12 34 56 78 9", "+", "(", ".*"])(
    "« %s » ne trouve pas",
    (typed) => {
      expect(matchesProfessionalSearch(YOUSSEF, typed)).toBe(false);
    },
  );

  it("nom en arabe, avec ou sans voyelles ni hamza ; compte sans numéro", () => {
    expect(matchesProfessionalSearch(SALMA, "سلمى امثال")).toBe(true);
    expect(matchesProfessionalSearch(SALMA, "06")).toBe(false);
  });
});
