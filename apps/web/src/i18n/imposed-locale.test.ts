import { describe, expect, it, vi } from "vitest";
import { imposedLocale } from "./imposed-locale";

// Ticket 033, CA1 bis : langue imposée par la page de présentation, avant tout cookie.
describe("imposedLocale", () => {
  it("prend la langue passée explicitement, sans lire la langue de la requête", async () => {
    const readRequestLocale = vi.fn(async () => "fr");
    expect(await imposedLocale("ar", readRequestLocale)).toBe("ar");
    expect(readRequestLocale).not.toHaveBeenCalled();
  });

  it("prend sinon la langue fixée par la mise en page (`setRequestLocale`)", async () => {
    expect(await imposedLocale(undefined, async () => "ar")).toBe("ar");
  });

  it("ignore une langue inconnue : la langue viendra du cookie", async () => {
    expect(await imposedLocale("en", async () => undefined)).toBeUndefined();
    expect(await imposedLocale(undefined, async () => "en")).toBeUndefined();
    expect(await imposedLocale(undefined, async () => undefined)).toBeUndefined();
  });
});
