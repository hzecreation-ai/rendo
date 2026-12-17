import { describe, expect, it } from "vitest";
import { isVideoVisible } from "./feature-flags";

describe("interrupteur VIDEO_VISIBLE de la tâche planifiée (ticket 022-d, CA2)", () => {
  it("absent : éteint (rappel_sur_place pour tous)", () => {
    expect(isVideoVisible({})).toBe(false);
  });

  it("« true » allume, « false » éteint", () => {
    expect(isVideoVisible({ VIDEO_VISIBLE: "true" })).toBe(true);
    expect(isVideoVisible({ VIDEO_VISIBLE: "false" })).toBe(false);
  });

  it.each(["TRUE", "1", "oui", " true", ""])("valeur illisible « %s » : éteint", (value) => {
    expect(isVideoVisible({ VIDEO_VISIBLE: value })).toBe(false);
  });
});
