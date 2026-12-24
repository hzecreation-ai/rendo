import { describe, expect, it } from "vitest";
import { isolateNameInText } from "./text-isolation";

describe("nom isolé dans un texte envoyé", () => {
  it("en arabe : entre U+2068 et U+2069", () => {
    expect(isolateNameInText("ar", "Rendo")).toBe("\u2068Rendo\u2069");
  });

  it("en français : tel quel", () => {
    expect(isolateNameInText("fr", "Rendo")).toBe("Rendo");
  });
});
