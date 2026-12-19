import { expect, test } from "@playwright/test";

// Ticket 025, CA2 : lien vérifié entre le site et l'appli Android (`/.well-known/assetlinks.json`, ADR 009).
// Le premier serveur n'a pas d'empreinte ; le deuxième a une empreinte fictive (`playwright.config.ts`).
const TEST_FINGERPRINT =
  "AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89";

test.describe("lien vérifié avec l'appli Android (CA2)", () => {
  test("sans empreinte réglée : 404", async ({ request }) => {
    const response = await request.get("/.well-known/assetlinks.json", { maxRedirects: 0 });
    expect(response.status()).toBe(404);
  });

  test("avec une empreinte réglée : le fichier en JSON, sans redirection, pour ma.rendo.app @android-linked", async ({
    request,
  }) => {
    const response = await request.get("/.well-known/assetlinks.json", { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toMatch(/^application\/json/);
    expect(await response.json()).toEqual([
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: {
          namespace: "android_app",
          package_name: "ma.rendo.app",
          sha256_cert_fingerprints: [TEST_FINGERPRINT],
        },
      },
    ]);
  });
});
