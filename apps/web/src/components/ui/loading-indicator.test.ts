import { describe, expect, it } from "vitest";
import { splitLoadingLabel } from "./loading-indicator";

// Ticket 032-b, CA11 : les points de suspension restent collés à la lettre qui les précède.
describe("libellé de chargement", () => {
  it("français : la dernière lettre et les points de suspension forment la fin insécable", () => {
    expect(splitLoadingLabel("Chargement…")).toEqual({ head: "Chargemen", tail: "t…" });
    expect(splitLoadingLabel("Enregistrement...")).toEqual({ head: "Enregistremen", tail: "t..." });
  });

  it("arabe : liant sans largeur de chaque côté de la coupure, le texte lu reste le même", () => {
    const { head, tail } = splitLoadingLabel("جارٍ التحميل…");
    expect(head).toBe("جارٍ التحمي‍");
    expect(tail).toBe("‍ل…");
    expect((head + tail).replaceAll("‍", "")).toBe("جارٍ التحميل…");
  });

  it("lettre arabe suivie d'un signe (voyelle) : un seul caractère visible, gardé entier", () => {
    expect(splitLoadingLabel("جارٍ…")).toEqual({ head: "جا‍", tail: "‍رٍ…" });
  });

  it("sans point final : rien n'est coupé", () => {
    expect(splitLoadingLabel("Chargement")).toEqual({ head: "Chargement", tail: "" });
    expect(splitLoadingLabel("…")).toEqual({ head: "", tail: "…" });
  });
});
