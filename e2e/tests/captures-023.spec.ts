import { mkdirSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { fakeOnLine } from "./support/offline-page";

// Ticket 023 : captures de la page « hors ligne » (téléphone, ordinateur, 320 px à 200 %, essai raté, vraie coupure
// du réseau) et des icônes du site installable (192, 512, masquable découpée en rond, carré arrondi et goutte,
// monochrome, iPhone). Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex.
// `docs/captures/023`) : `CAPTURES_DIR=… pnpm exec playwright test captures-023 --project=chromium-phone
// --project=chromium-desktop` depuis `e2e/`, le site construit.
const capturesDir = process.env.CAPTURES_DIR;

test.use({ serviceWorkers: "allow" });

const shot = (file: string) => path.join(capturesDir!, file);

test.describe("captures du ticket 023", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  test.describe.configure({ timeout: 120_000 });
  test.beforeAll(() => mkdirSync(capturesDir!, { recursive: true }));

  test("page hors ligne : téléphone ou ordinateur, page entière", async ({ page }, testInfo) => {
    const device = testInfo.project.name.includes("phone") ? "telephone" : "ordinateur";
    await fakeOnLine(page, false);
    await page.goto("/hors-ligne");
    await page.screenshot({ path: shot(`hors-ligne-${device}.png`), fullPage: true });
  });

  test("page hors ligne : vraie coupure du réseau sur /pro, puis « Réessayer » raté", async ({
    page,
    context,
  }, testInfo) => {
    const device = testInfo.project.name.includes("phone") ? "telephone" : "ordinateur";
    await page.goto("/");
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise((resolve) => navigator.serviceWorker.addEventListener("controllerchange", resolve));
      }
    });
    await context.setOffline(true);
    await page.goto("/pro");
    await page.screenshot({ path: shot(`hors-ligne-coupure-pro-${device}.png`) });
    await page.getByRole("button", { name: "Réessayer", exact: true }).click();
    await expect(page.locator("#offline-status-fr")).not.toBeEmpty();
    await page.screenshot({ path: shot(`hors-ligne-essai-rate-fr-${device}.png`) });
    await page.getByRole("button", { name: "إعادة المحاولة" }).click();
    await expect(page.locator("#offline-status-ar")).not.toBeEmpty();
    await page.locator('section[lang="ar"]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: shot(`hors-ligne-essai-rate-ar-${device}.png`) });
    await context.setOffline(false);
  });

  test("page hors ligne : 320 px, police à 200 %", async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes("phone"), "une seule fois, sur le téléphone");
    await fakeOnLine(page, false);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/hors-ligne");
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await page.screenshot({ path: shot("hors-ligne-320px-200pc.png"), fullPage: true });
  });

  test("icônes du site installable", async ({ page, request }, testInfo) => {
    test.skip(!testInfo.project.name.includes("desktop"), "une seule fois, sur l'ordinateur");
    const dataUrl = async (address: string) =>
      `data:image/png;base64,${(await (await request.get(address)).body()).toString("base64")}`;
    const any192 = await dataUrl("/icons/rendo-192.png");
    const any512 = await dataUrl("/icons/rendo-512.png");
    const maskable = await dataUrl("/icons/rendo-maskable-512.png");
    const monochrome = await dataUrl("/icons/rendo-monochrome-512.png");
    const apple = await dataUrl("/apple-icon.png");
    const cell = (content: string, label: string) =>
      `<figure>${content}<figcaption>${label}</figcaption></figure>`;
    const img = (src: string, size: number, style = "") =>
      `<img src="${src}" style="width:${size}px;height:${size}px;${style}" alt="">`;
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.setContent(
      `<style>body{margin:24px;font:14px system-ui,sans-serif;background:#e6e6ea}` +
        `section{display:flex;flex-wrap:wrap;gap:24px;align-items:flex-end;margin-bottom:32px}` +
        `figure{margin:0;text-align:center}figcaption{margin-top:6px;max-width:200px}` +
        `.mono{-webkit-mask-size:cover;mask-size:cover;background:#1f3550;width:160px;height:160px;border-radius:50%}` +
        `.guide{position:relative;display:inline-block}.guide::after{content:"";position:absolute;inset:17%;` +
        `border:2px dashed #b0144a;border-radius:50%}</style>` +
        `<h1>Icônes du site installable (ticket 023)</h1>` +
        `<section>${cell(img(any192, 192), "192 « any » (taille réelle)")}` +
        `${cell(img(any512, 256), "512 « any » (réduite)")}` +
        `${cell(img(apple, 180), "iPhone 180 × 180, fond crème plein")}</section>` +
        `<section>${cell(`<span class="guide">${img(maskable, 200)}</span>`, "masquable, entière (pointillé : cercle de 66 %)")}` +
        `${cell(img(maskable, 160, "border-radius:50%"), "découpée en rond")}` +
        `${cell(img(maskable, 160, "border-radius:22%"), "carré arrondi")}` +
        `${cell(img(maskable, 160, "border-radius:50% 50% 50% 12%"), "goutte")}` +
        `${cell(`<div class="mono" style="-webkit-mask-image:url(${monochrome});mask-image:url(${monochrome})"></div>`, "monochrome, peinte par le téléphone (exemple bleu)")}</section>`,
    );
    await page.screenshot({ path: shot("icones.png"), fullPage: true });
  });
});
