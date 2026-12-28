import { type Page, type Request, expect, request as requests, test } from "@playwright/test";
import { addEntries, addSuspension, recordPathOf } from "./helpers/admin-history";
import {
  createListedProfessional,
  ensureUser,
  listServer,
  openSession,
  signInAsAdmin,
} from "./helpers/admin-login";
import { readJson } from "./helpers/database";
import { uniqueEmail } from "./helpers/pro-login";

// Tickets 059-m et 059-n : les actions du serveur appelées directement, sans passer par leur écran. Les vraies demandes de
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

type CapturedAction = Awaited<ReturnType<typeof captureAction>>;

/** La même demande, envoyée par une autre personne, à la même adresse ou à une autre. */
async function send(
  baseURL: string | undefined,
  action: CapturedAction,
  cookie: { name: string; value: string } | null,
  address = action.url,
) {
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
        const answer = await send(baseURL, action, cookie);
        const unknown = await send(baseURL, action, cookie, "/zdmqn/professionnelx/1/paiemenx");
        expect(answer.status, `${label}, ${person}`).toBeGreaterThanOrEqual(400);
        expect(answer.status, `${label}, ${person}`).toBe(unknown.status);
        for (const { body, headers } of [
          answer,
          await send(baseURL, action, cookie, "/"),
          await send(baseURL, action, cookie, "/pro"),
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
        const answer = await send(baseURL, action, cookie);
        expect(answer.status, age).toBe(200);
        expect(answer.body, age).toContain("CODE_REQUIRED");
      }
      const answer = await send(baseURL, previewed, cookie);
      if (age === "16 minutes") expect(answer.body).toContain("shownEffect");
      else {
        expect(answer.headers["x-action-redirect"], age).toContain("/admin/verification");
        expect(answer.body, age).not.toContain("shownEffect");
      }
    }
    expect(stateOf()).toEqual(before);

    // Preuve que les demandes prises étaient bonnes : les mêmes, avec un code récent, enregistrent.
    const recent = openSession(adminEmail, secret, 0);
    expect((await send(baseURL, voided, recent)).headers["x-action-redirect"]).toContain(
      "resultat=enregistre",
    );
    expect(stateOf()).toEqual({ ...before, voided: 1, actions: before.actions + 1 });
    // Le paiement montrait l'échéance d'avant l'annulation : la situation a changé, rien n'est noté.
    expect((await send(baseURL, paid, recent)).body).toContain("CHANGED");
    expect(stateOf()).toMatchObject({ entries: before.entries, notices: 0 });
  },
);

test(
  "prolonger, suspendre, réactiver, activer la visio, appelées directement : mêmes refus, puis la preuve (059-n)",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    test.slow();
    const { email: adminEmail, secret } = listServer();
    const newPro = (label: string, createdDaysAgo: number) => {
      const email = uniqueEmail();
      createListedProfessional({ name: `Direct ${label}`, email, createdDaysAgo });
      return email;
    };
    const extended = newPro("prolongé", 10);
    const suspended = newPro("suspendu", 10);
    const reactivated = newPro("réactivé", 10);
    addSuspension(reactivated, { daysAgo: 1, reason: "Litige", due: 20, state: "TRIAL" });
    const withoutVideo = newPro("sans visio", 45);
    addEntries(withoutVideo, [
      {
        recordedDaysAgo: 16,
        effect: { due: [-15, 350], status: ["TRIAL", "ACTIVE"] },
        payment: { plan: "WITHOUT_VIDEO", months: 12, amountCentimes: 100, method: "CASH" },
      },
    ]);
    const emails = [extended, suspended, reactivated, withoutVideo];
    const ids = emails.map((email) => `'${recordPathOf(email).split("/").at(-1)!}'`).join(", ");
    const stateOf = () =>
      readJson<{ entries: number; suspended: number; actions: number; notices: number }>(
        `SELECT json_build_object(` +
          `'entries', (SELECT count(*) FROM "SubscriptionEntry" WHERE "professionalId" IN (${ids})), ` +
          `'suspended', (SELECT count(*) FROM "SubscriptionSuspension" WHERE "professionalId" IN (${ids}) AND "liftedAt" IS NULL), ` +
          `'actions', (SELECT count(*) FROM "AdminAction" WHERE "professionalId" IN (${ids})), ` +
          `'notices', (SELECT count(*) FROM "SubscriptionNotice" WHERE "professionalId" IN (${ids})))`,
      );
    const before = stateOf();

    await signInAsAdmin(context, baseURL, listServer());
    const open = async (email: string, screen: string) => {
      await page.goto(`${recordPathOf(email)}/${screen}`);
      await expect(page.locator("form[data-hydrated]")).toBeVisible();
    };
    const captureSubmit = (name: string | RegExp) =>
      captureAction(
        page,
        () => page.locator("main").getByRole("button", { name }).click(),
        (body) => body.includes("submissionKey"),
      );
    const reason = page.getByLabel("Motif (visible ici seulement)");
    const days = page.getByLabel("Nombre de jours (1 à 365)");

    await open(extended, "prolonger");
    const previewed = await captureAction(
      page,
      () => days.fill("9"),
      (body) => body.includes("days") && !body.includes("submissionKey"),
    );
    await days.fill("10");
    await expect(page.locator("[data-preview]").getByText(/^Échéance/)).toBeVisible();
    await reason.fill("Direct");
    const extension = await captureSubmit(/^Prolonger jusqu'au/);
    await open(suspended, "suspendre");
    await reason.fill("Direct");
    const suspension = await captureSubmit("Oui, suspendre");
    await open(reactivated, "reactiver");
    const reactivation = await captureSubmit("Réactiver");
    await open(withoutVideo, "activer-la-visio");
    await reason.fill("Direct");
    const activation = await captureSubmit(/^Activer la visio jusqu'au/);

    const writes = {
      prolonger: extension,
      suspendre: suspension,
      réactiver: reactivation,
      "activer la visio": activation,
    };
    const other = uniqueEmail();
    ensureUser(other);
    for (const [person, cookie] of [
      ["visiteur", null],
      ["autre compte, code récent forgé", openSession(other, secret, 0)],
      ["le professionnel lui-même", openSession(suspended, secret, 0)],
    ] as const) {
      for (const [label, action] of Object.entries({ aperçu: previewed, ...writes })) {
        const answer = await send(baseURL, action, cookie);
        const unknown = await send(baseURL, action, cookie, "/zdmqn/professionnelx/1/prolongex");
        expect(answer.status, `${label}, ${person}`).toBeGreaterThanOrEqual(400);
        expect(answer.status, `${label}, ${person}`).toBe(unknown.status);
        for (const { body, headers } of [answer, await send(baseURL, action, cookie, "/pro")]) {
          expect(body, `${label}, ${person}`).not.toMatch(/Échéance|shownEffect|Direct |CODE_REQUIRED/);
          expect(headers["x-action-redirect"] ?? "", `${label}, ${person}`).not.toContain("/admin");
        }
      }
    }
    for (const age of [null, 16, 180]) {
      const cookie = openSession(adminEmail, secret, age);
      for (const [label, action] of Object.entries(writes)) {
        const answer = await send(baseURL, action, cookie);
        expect(answer.status, `${label}, ${age}`).toBe(200);
        expect(answer.body, `${label}, ${age}`).toContain("CODE_REQUIRED");
      }
      const answer = await send(baseURL, previewed, cookie);
      if (age === 16) expect(answer.body).toContain("shownEffect");
      else {
        expect(answer.headers["x-action-redirect"], String(age)).toContain("/admin/verification");
        expect(answer.body, String(age)).not.toContain("shownEffect");
      }
    }
    expect(stateOf()).toEqual(before);

    // Les mêmes demandes, avec un code récent, enregistrent ; envoyées deux fois, une seule fois.
    const recent = openSession(adminEmail, secret, 0);
    for (const [label, action] of Object.entries(writes)) {
      expect((await send(baseURL, action, recent)).headers["x-action-redirect"], label).toContain(
        "resultat=enregistre",
      );
      const again = await send(baseURL, action, recent);
      expect(again.headers["x-action-redirect"], label).toContain("/admin/professionnels/");
      expect(again.headers["x-action-redirect"], label).not.toContain("resultat=change");
    }
    // Suspendu : un de plus, un de moins. Un seul e-mail, celui de la suspension.
    expect(stateOf()).toEqual({
      entries: before.entries + 2,
      suspended: before.suspended,
      actions: before.actions + 4,
      notices: 1,
    });
  },
);
