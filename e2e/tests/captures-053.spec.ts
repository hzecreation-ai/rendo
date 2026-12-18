import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { addWeeklyAvailability, createProfessionalProfile } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 053 : captures de l'icône de Rendo. Icônes agrandies (16, 32 et 180 px) ; pages (présentation, agenda du
// professionnel) sous une barre d'onglets RECONSTITUÉE : un navigateur sans fenêtre n'a pas d'onglet, la barre est
// donc dessinée ici, avec l'icône et le titre réellement déclarés par la page (`link[rel=icon]`, `<title>`). Ne
// tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/053`) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-053 --project=chromium-desktop` depuis `e2e/`, le site construit.
const capturesDir = process.env.CAPTURES_DIR;

/** Images d'un `.ico` (PNG), en adresses `data:`. */
function icoImagesAsDataUrls(ico: Buffer): { size: number; src: string }[] {
  return Array.from({ length: ico.readUInt16LE(4) }, (_, index) => {
    const entry = 6 + 16 * index;
    const offset = ico.readUInt32LE(entry + 12);
    const png = ico.subarray(offset, offset + ico.readUInt32LE(entry + 8));
    return { size: ico.readUInt8(entry), src: `data:image/png;base64,${png.toString("base64")}` };
  });
}

/** Capture de la page sous une barre d'onglets dessinée avec son icône (SVG déclaré) et son titre. */
async function captureWithTab(page: Page, address: string, file: string) {
  await page.goto(address);
  await expect(page.locator("h1").first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  const title = await page.title();
  const iconHref = await page.locator('head link[rel="icon"][type="image/svg+xml"]').getAttribute("href");
  const icon = await (await page.request.get(new URL(iconHref!, page.url()).href)).body();
  const shot = await page.screenshot();
  const { width } = page.viewportSize()!;
  const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  await page.setContent(
    `<style>body{margin:0;font:12px system-ui,sans-serif}.bar{background:#dee1e6;padding:8px 8px 0;display:flex}` +
      `.tab{background:#fff;border-radius:8px 8px 0 0;padding:8px 12px;display:flex;gap:8px;align-items:center;width:240px}` +
      `.tab span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.note{margin-inline-start:auto;color:#555;padding:8px}` +
      `img.page{display:block;width:${width}px}</style>` +
      `<div class="bar"><div class="tab"><img src="data:image/svg+xml;base64,${icon.toString("base64")}" width="16" height="16" alt="">` +
      `<span>${escape(title)}</span></div><div class="note">barre d'onglets reconstituée</div></div>` +
      `<img class="page" src="data:image/png;base64,${shot.toString("base64")}" alt="">`,
  );
  await page.screenshot({ path: path.join(capturesDir!, file), fullPage: true });
}

test.describe("captures du ticket 053", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  test.describe.configure({ timeout: 120_000 });

  test("icônes agrandies : 16, 32 et 180 px", async ({ page, request }) => {
    mkdirSync(capturesDir!, { recursive: true });
    const ico = icoImagesAsDataUrls(await (await request.get("/favicon.ico")).body());
    const svg = `data:image/svg+xml;base64,${(await (await request.get("/icon.svg")).body()).toString("base64")}`;
    const apple = `data:image/png;base64,${(await (await request.get("/apple-icon.png")).body()).toString("base64")}`;
    const cell = (src: string, size: number, zoom: number, label: string) =>
      `<figure><img src="${src}" style="width:${size * zoom}px;height:${size * zoom}px"><figcaption>${label}</figcaption></figure>`;
    const zoomOf = (size: number) => (size === 16 ? 16 : 8);
    await page.setViewportSize({ width: 1200, height: 720 });
    await page.setContent(
      `<style>body{margin:24px;font:16px sans-serif;background:#ddd}main{display:flex;gap:24px;align-items:end}` +
        `img{image-rendering:pixelated;display:block}figure{margin:0}</style><main>` +
        ico
          .map(({ size, src }) => cell(src, size, zoomOf(size), `favicon.ico ${size} px (×${zoomOf(size)})`))
          .join("") +
        cell(apple, 180, 1, "apple-icon.png 180 px") +
        `</main><main style="margin-top:24px">` +
        ico.map(({ size, src }) => cell(src, size, 1, `${size} px réel`)).join("") +
        cell(svg, 16, 1, "icon.svg 16 px") +
        cell(svg, 32, 1, "icon.svg 32 px") +
        cell(svg, 16, 16, "icon.svg dessiné à 256 px") +
        `</main>`,
    );
    await page.screenshot({ path: path.join(capturesDir!, "icones-agrandies.png") });
  });

  test("onglet : présentation (fr, ar) et agenda du professionnel (thème Encre)", async ({ page }) => {
    mkdirSync(capturesDir!, { recursive: true });
    await captureWithTab(page, "/", "onglet-presentation.png");
    await captureWithTab(page, "/ar", "onglet-presentation-ar.png");
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, "INK", `icone-${randomUUID().slice(0, 8)}`);
    addWeeklyAvailability(email);
    await captureWithTab(page, "/pro", "onglet-agenda-pro.png");
  });
});
