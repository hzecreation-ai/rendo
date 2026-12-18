import { describe, expect, it } from "vitest";
import { toSingleLine, toSingleLineWithCaret } from "./single-line";

describe("toSingleLine (ticket 049, CA2)", () => {
  it("laisse un texte d'une ligne tel quel", () => {
    expect(toSingleLine("Nadia Tazi")).toBe("Nadia Tazi");
    expect(toSingleLine("نادية التازي")).toBe("نادية التازي");
  });

  it("remplace chaque retour à la ligne collé par une espace", () => {
    expect(toSingleLine("Nadia\nTazi")).toBe("Nadia Tazi");
    expect(toSingleLine("Nadia\r\nTazi")).toBe("Nadia Tazi");
    expect(toSingleLine("Nadia\rTazi")).toBe("Nadia Tazi");
    expect(toSingleLine("Coach\u2028sportif\u2029Rabat")).toBe("Coach sportif Rabat");
  });

  it("garde une espace par retour à la ligne (les espaces en trop sont retirées par le serveur)", () => {
    expect(toSingleLine("Nadia\n\nTazi\n")).toBe("Nadia  Tazi ");
  });

  it("ne touche pas aux tabulations ni aux autres espaces", () => {
    expect(toSingleLine("Nadia\tTazi")).toBe("Nadia\tTazi");
  });
});

describe("toSingleLineWithCaret", () => {
  it("garde le curseur à la même place quand rien ne change", () => {
    expect(toSingleLineWithCaret("Nadia Tazi", 5)).toEqual({ value: "Nadia Tazi", caret: 5 });
  });

  it("garde le curseur après le texte collé", () => {
    expect(toSingleLineWithCaret("Nadia\nTazi", 10)).toEqual({ value: "Nadia Tazi", caret: 10 });
  });

  it("recule le curseur d'un caractère par « \\r\\n » placé avant lui", () => {
    expect(toSingleLineWithCaret("a\r\nb\r\nc", 7)).toEqual({ value: "a b c", caret: 5 });
    expect(toSingleLineWithCaret("a\r\nb\r\nc", 4)).toEqual({ value: "a b c", caret: 3 });
  });
});
