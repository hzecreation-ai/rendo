import path from "node:path";
import { expect, test } from "@playwright/test";

// Captures de la page de présentation pour le porteur (ticket 033) : seulement si `CAPTURES_DIR` est posée, avec
// Chromium (téléphone et ordinateur), en français et en arabe, plus 320 px avec la police à 200 %.
// Les images restent hors du dépôt.
const capturesDirectory = process.env.CAPTURES_DIR;

for (const locale of ["fr", "ar"] as const) {
  test(`captures de la page de présentation en ${locale}`, async ({ page, browserName }, testInfo) => {
    test.skip(
      !capturesDirectory || browserName !== "chromium",
      "captures demandées seulement avec CAPTURES_DIR",
    );
    const device = testInfo.project.name.endsWith("phone") ? "telephone" : "ordinateur";
    const pagePath = locale === "fr" ? "/" : "/ar";
    const shot = (name: string) =>
      page.screenshot({
        path: path.join(capturesDirectory ?? "", `presentation-${locale}-${device}${name}.png`),
        fullPage: true,
      });

    await page.goto(pagePath);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await shot("");

    if (device === "telephone") {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(pagePath);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await page.evaluate(() => document.fonts.ready);
      await shot("-320px-200pc");
    }
  });
}
