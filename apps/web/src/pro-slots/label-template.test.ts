import { describe, expect, it } from "vitest";
import { TEMPLATE_MARKERS, fillTemplate } from "./label-template";

describe("fillTemplate (textes de P3 remplis dans le navigateur)", () => {
  it("remplace chaque repère, autant de fois qu'il apparaît", () => {
    const template = `Début, ${TEMPLATE_MARKERS.day}, plage ${TEMPLATE_MARKERS.n} (${TEMPLATE_MARKERS.day})`;
    expect(fillTemplate(template, { day: "lundi", n: 2 })).toBe("Début, lundi, plage 2 (lundi)");
  });

  it("garde tel quel un « $ » dans une valeur (pas de motif de remplacement)", () => {
    expect(fillTemplate(`x ${TEMPLATE_MARKERS.hours} y`, { hours: "$& $1 $$" })).toBe("x $& $1 $$ y");
  });

  it("laisse un repère sans valeur", () => {
    expect(fillTemplate(TEMPLATE_MARKERS.day, {})).toBe(TEMPLATE_MARKERS.day);
  });
});
