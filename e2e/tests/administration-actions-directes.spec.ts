import { type Page, type Request, expect, request as requests, test } from "@playwright/test";
import { addEntries, recordPathOf } from "./helpers/admin-history";
import {
  createListedProfessional,
  ensureUser,
  listServer,
  openSession,
  signInAsAdmin,
} from "./helpers/admin-login";
import { readJson } from "./helpers/database";
import { uniqueEmail } from "./helpers/pro-login";

// Ticket 059-m : les actions du serveur appelées directement, sans passer par leur écran. Les vraies demandes de
// l'administrateur sont prises dans le navigateur, sans partir, puis envoyées par d'autres personnes.

const NO_BREAK = "\u00A0";

/** Demande d'action serveur que `trigger` ferait partir ; elle n'arrive jamais au serveur. */
async function captureAction(page: Page, trigger: () => Promise<void>, isWanted: (body: string) => boolean) {
  let captured: Request | null = null;
  await page.route("**/admin/**", (route) => {
    const sent = route.request();
    if (sent.method() !== "POST" || !isWanted(sent.postDataBuffer()?.toString("utf8") ?? "")) {
      return route.fallback();
    }
    captured = sent;
    return route.abort();
  });
  await trigger();
  await expect.poll(() => captured !== null).toBe(true);
  await page.unroute("**/admin/**");
  const { "next-action": action, "content-type": contentType } = await captured!.allHeaders();
  expect(action).toBeTruthy();
  return {
    url: captured!.url(),
    headers: { "next-action": action!, "content-type": contentType!, accept: "text/x-component" },
    data: captured!.postDataBuffer()!,
  };
}

test(
  "actions appelées directement : refusées sans session, à un professionnel, sans code ou après 15 minutes",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    const email = uniqueEmail();
    const name = `Direct ${email.split("@")[0]!}`;
    createListedProfessional({ name, email, createdDaysAgo: 10 });
    addEntries(email, [
      {
        recordedDaysAgo: 1,
        effect: { due: [20, 27], status: ["TRIAL", "TRIAL"] },
        extension: { days: 7, reason: "Geste" },
      },
    ]);
    const path = recordPathOf(email);
    const stateOf = () =>
      readJson<{ entries: number; voided: number; actions: number; notices: number }>(
        `SELECT json_build_object(` +
          `'entries', (SELECT count(*) FROM "SubscriptionEntry" WHERE "professionalId" = p."id"), ` +
          `'voided', (SELECT count(*) FROM "SubscriptionEntry" WHERE "professionalId" = p."id" AND "voidedAt" IS NOT NULL), ` +
          `'actions', (SELECT count(*) FROM "AdminAction" WHERE "professionalId" = p."id"), ` +
          `'notices', (SELECT count(*) FROM "SubscriptionNotice" WHERE "professionalId" = p."id")) ` +
          `FROM "Professional" p WHERE p."id" = '${path.split("/").at(-1)!}'`,
      );
    const before = stateOf();

    await signInAsAdmin(context, baseURL, listServer());
    await page.goto(`${path}/paiement`);
    await expect(page.locator("form[data-hydrated]")).toBeVisible();
    await page.getByRole("radio", { name: "Avec visio", exact: true }).check();
    await page.getByRole("radio", { name: "Espèces", exact: true }).check();
    const previewed = await captureAction(
      page,
      () => page.getByRole("radio", { name: `1${NO_BREAK}mois`, exact: true }).check(),
      (body) => body.includes("receivedOn") && !body.includes("submissionKey"),
    );
    // Durée choisie de nouveau : l'aperçu arrive cette fois, et part avec le paiement.
    await page.getByRole("radio", { name: `1${NO_BREAK}an`, exact: true }).check();
    await expect(page.locator("[data-preview]").getByText(/^Échéance/)).toBeVisible();
    const paid = await captureAction(
      page,
      () => page.getByRole("button", { name: "Enregistrer le paiement" }).click(),
      (body) => body.includes("submissionKey"),
    );
    await page.goto(path);
    await page.getByRole("link", { name: "Annuler cette ligne" }).click();
    await expect(page.locator("form[data-hydrated]")).toBeVisible();
    await page.getByLabel("Motif (visible ici seulement)").fill("Direct");
    const voided = await captureAction(
      page,
      () => page.getByRole("button", { name: "Oui, annuler la ligne" }).click(),
      (body) => body.includes("submissionKey"),
    );

    const send = async (
      action: typeof paid,
      cookie: { name: string; value: string } | null,
      address = action.url,
    ) => {
      const other = await requests.newContext({ baseURL: baseURL! });
      try {
        const response = await other.post(address, {
          data: action.data,
          maxRedirects: 0,
          headers: {
            ...action.headers,
            origin: baseURL!,
            ...(cookie ? { cookie: `${cookie.name}=${cookie.value}` } : {}),
          },
        });
        return { status: response.status(), headers: response.headers(), body: await response.text() };
      } finally {
        await other.dispose();
      }
    };

    const { email: adminEmail, secret } = listServer();
    const professional = uniqueEmail();
    ensureUser(professional);
    const actions = { aperçu: previewed, paiement: paid, annulation: voided };
    // Ni session, ni compte de l'administrateur : la réponse d'une adresse inconnue, rien de la fiche. L'action envoyée à
    // une page ouverte à cette personne n'est pas faite non plus : Next.js sait la faire suivre à la page qui la porte.
    for (const [person, cookie] of [
      ["visiteur", null],
      ["autre compte", openSession(professional, secret)],
      ["le professionnel lui-même", openSession(email, secret)],
      ["autre compte, code récent forgé", openSession(professional, secret, 0)],
    ] as const) {
      for (const [label, action] of Object.entries(actions)) {
        const answer = await send(action, cookie);
        const unknown = await send(action, cookie, "/zdmqn/professionnelx/1/paiemenx");
        expect(answer.status, `${label}, ${person}`).toBeGreaterThanOrEqual(400);
        expect(answer.status, `${label}, ${person}`).toBe(unknown.status);
        for (const { body, headers } of [
          answer,
          await send(action, cookie, "/"),
          await send(action, cookie, "/pro"),
        ]) {
          expect(body, `${label}, ${person}`).not.toMatch(/Échéance|shownEffect|Direct |CODE_REQUIRED/);
          expect(headers["x-action-redirect"] ?? "", `${label}, ${person}`).not.toContain("/admin");
        }
      }
    }
    // Administrateur sans code récent : rien n'est lu ni écrit.
    for (const [age, cookie] of [
      ["jamais", openSession(adminEmail, secret)],
      ["16 minutes", openSession(adminEmail, secret, 16)],
      ["3 heures", openSession(adminEmail, secret, 180)],
    ] as const) {
      for (const action of [paid, voided]) {
        const answer = await send(action, cookie);
        expect(answer.status, age).toBe(200);
        expect(answer.body, age).toContain("CODE_REQUIRED");
      }
      const answer = await send(previewed, cookie);
      if (age === "16 minutes") expect(answer.body).toContain("shownEffect");
      else {
        expect(answer.headers["x-action-redirect"], age).toContain("/admin/verification");
        expect(answer.body, age).not.toContain("shownEffect");
      }
    }
    expect(stateOf()).toEqual(before);

    // Preuve que les demandes prises étaient bonnes : les mêmes, avec un code récent, enregistrent.
    const recent = openSession(adminEmail, secret, 0);
    expect((await send(voided, recent)).headers["x-action-redirect"]).toContain("resultat=enregistre");
    expect(stateOf()).toEqual({ ...before, voided: 1, actions: before.actions + 1 });
    // Le paiement montrait l'échéance d'avant l'annulation : la situation a changé, rien n'est noté.
    expect((await send(paid, recent)).body).toContain("CHANGED");
    expect(stateOf()).toMatchObject({ entries: before.entries, notices: 0 });
  },
);
