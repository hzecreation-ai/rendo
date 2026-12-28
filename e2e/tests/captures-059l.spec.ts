import { expect, type Page, test } from "@playwright/test";
import {
  type TestEffect,
  type TestEntry,
  addAccessActions,
  addEntries,
  addSuspension,
  addUnsentNotice,
  addUsage,
  eraseAccount,
  recordPathOf,
} from "./helpers/admin-history";
import {
  ADMIN_PATH,
  createListedProfessional,
  listServer,
  notOpenServer,
  signInAsAdmin,
} from "./helpers/admin-login";
import { runSql } from "./helpers/database";
import { enlargeText } from "./support/page-checks";

// Ticket 059-l : captures pour la validation du porteur (administration, A3 et A4). Ne tournent que si `CAPTURES_DIR` est
// donné (dossier hors du dépôt Git), avec une base à part pour que le journal n'ait que les comptes fictifs, et un seul
// test à la fois : `CAPTURES_DIR=… E2E_DATABASE_URL=…/rdv_e2e_captures_059l pnpm test:e2e captures-059l --workers=1`.
// Avant chaque image, les montants deviennent « [prix] ».
const capturesDir = process.env.CAPTURES_DIR;
const DOMAIN = "captures-059l.example";
const LONG_REASON =
  "Le professionnel a appelé pour dire que son virement est parti de la banque lundi, mais que la banque demande encore deux jours. ".repeat(
    4,
  );

/** Une activation de la visio ne change ni l'échéance ni l'état. */
const ACTIVE_UNCHANGED: TestEffect = { due: [350, 350], status: ["ACTIVE", "ACTIVE"] };

const emailOf = (name: string) => `${name}@${DOMAIN}`;

/** Vide le journal et le registre : jamais ailleurs que sur la base des captures. */
function cleanUp() {
  if (!process.env.E2E_RESOLVED_DATABASE_URL?.includes("captures")) {
    throw new Error("Captures : donner une base à part dans E2E_DATABASE_URL (voir en tête du fichier).");
  }
  runSql(
    `DELETE FROM "AdminAction"; DELETE FROM "SubscriptionEntry"; DELETE FROM "User" WHERE "email" LIKE '%@${DOMAIN}';`,
  );
}

function createPeople() {
  cleanUp();
  const nadia = emailOf("nadia");
  createListedProfessional({
    name: "Nadia Exemple",
    email: nadia,
    phoneE164: "+212600000021",
    createdDaysAgo: 40,
  });
  addEntries(nadia, [
    {
      recordedDaysAgo: 12,
      effect: { due: [-10, -3], status: ["TRIAL", "TRIAL"] },
      extension: { days: 7, reason: "Virement annoncé" },
    },
  ]);
  addUnsentNotice(nadia, { kind: "GRACE", status: "FAILED", daysAgo: 2 });
  addUnsentNotice(nadia, { kind: "REMINDER_1", status: "PLANNED", daysAgo: 4 });
  addUsage(nadia, [
    { kind: "WA_UTILITY", quantity: 34, daysAgo: 0 },
    { kind: "WA_UTILITY", quantity: 178, daysAgo: 32 },
    { kind: "VIDEO_PARTICIPANT_MINUTES", quantity: 480, daysAgo: 0 },
    { kind: "VIDEO_PARTICIPANT_MINUTES", quantity: 2_280, daysAgo: 32 },
  ]);

  const yasmine = emailOf("yasmine");
  createListedProfessional({
    name: "Yasmine Exemple",
    email: yasmine,
    phoneE164: "+212600000022",
    isPhoneProven: true,
    createdDaysAgo: 25,
  });
  addEntries(yasmine, [
    {
      recordedDaysAgo: 3,
      effect: { due: [5, 370], status: ["TRIAL", "ACTIVE"] },
      payment: { plan: "WITHOUT_VIDEO", months: 12, amountCentimes: 100, method: "BANK_TRANSFER" },
      voided: {
        daysAgo: 2.9,
        reason: "Durée fausse",
        effect: { due: [370, 5], status: ["ACTIVE", "TRIAL"] },
      },
    },
    {
      recordedDaysAgo: 2,
      effect: { due: [5, 36], status: ["TRIAL", "ACTIVE"] },
      payment: {
        plan: "WITHOUT_VIDEO",
        months: 1,
        amountCentimes: 100,
        method: "CASH",
        note: "Remis en main propre",
      },
    },
  ]);

  // Sans visio depuis la fin de l'essai ; chez Omar, visio activée par erreur puis annulée, et activée pour de bon.
  for (const [name, displayName, phoneE164, activations] of [
    ["samir", "Samir Exemple", "+212600000024", []],
    [
      "omar",
      "Omar Exemple",
      "+212600000025",
      [
        {
          recordedDaysAgo: 4,
          effect: ACTIVE_UNCHANGED,
          videoReason: "Demande par téléphone",
          voided: { daysAgo: 3.9, reason: "Complément pas encore réglé", effect: ACTIVE_UNCHANGED },
        },
        {
          recordedDaysAgo: 1,
          effect: ACTIVE_UNCHANGED,
          videoReason: "Complément réglé en espèces, remis en main propre",
        },
      ],
    ],
  ] satisfies [string, string, string, TestEntry[]][]) {
    createListedProfessional({
      name: displayName,
      email: emailOf(name),
      phoneE164,
      isPhoneProven: true,
      createdDaysAgo: 45,
    });
    addEntries(emailOf(name), [
      {
        recordedDaysAgo: 16,
        effect: { due: [-15, 350], status: ["TRIAL", "ACTIVE"] },
        payment: { plan: "WITHOUT_VIDEO", months: 12, amountCentimes: 100, method: "BANK_TRANSFER" },
      },
      ...activations,
    ]);
  }

  const studio = emailOf("studio");
  createListedProfessional({ name: "Studio Exemple", email: studio, createdDaysAgo: 8 });
  addSuspension(studio, { daysAgo: 1, reason: "Page trompeuse", due: 22, state: "TRIAL" });
  addSuspension(studio, {
    daysAgo: 6,
    liftedDaysAgo: 5,
    reason: "Doublon de compte",
    due: 22,
    state: "TRIAL",
  });

  const long = emailOf("cabinet");
  createListedProfessional({
    name: "Cabinet Exemple de traduction juridique et assermentée, Fès",
    email: long,
    phoneE164: "+212600000023",
    createdDaysAgo: 20,
  });
  addEntries(long, [
    {
      recordedDaysAgo: 4,
      effect: { due: [10, 24], status: ["TRIAL", "TRIAL"] },
      extension: { days: 14, reason: LONG_REASON.slice(0, 500) },
    },
  ]);

  createListedProfessional({
    name: "سلمى مثال",
    email: emailOf("salma"),
    createdDaysAgo: 20,
    isDeleting: true,
  });
  runSql(`UPDATE "Professional" SET "locale" = 'ar' WHERE "displayName" = 'سلمى مثال';`);

  const erased = emailOf("parti");
  createListedProfessional({ name: "Parti Exemple", email: erased, createdDaysAgo: 60 });
  addEntries(erased, [
    {
      recordedDaysAgo: 7,
      effect: { due: [-30, 1], status: ["SUSPENDED_UNPAID", "ACTIVE"] },
      payment: { months: 1, amountCentimes: 100, method: "CASH" },
    },
  ]);
  eraseAccount(erased);
  addAccessActions(["ACCESS_GRANTED", "CODE_REFUSED"]);
}

async function capture(page: Page, name: string, isMobile: boolean) {
  await page.mouse.move(0, 0);
  await page.evaluate(async () => {
    await document.fonts.ready;
    const walker = document.createTreeWalker(document.querySelector("main")!, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const { currentNode } = walker;
      currentNode.textContent = currentNode.textContent!.replace(/\d[\d\u202F]*,\d\d\u00A0DH/g, "[prix]");
    }
  });
  await page.screenshot({
    path: `${capturesDir}/${name}-${isMobile ? "telephone" : "ordinateur"}.png`,
    fullPage: true,
  });
}

test.describe("captures du ticket 059-l", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures avec Chromium seulement");

  test("fiches et journal", { tag: "@pro-codes-paused" }, async ({ page, context, baseURL, isMobile }) => {
    createPeople();
    await signInAsAdmin(context, baseURL, listServer());
    await page.goto(ADMIN_PATH);
    await expect(page.getByRole("searchbox")).toHaveAttribute("data-hydrated", "");
    await capture(page, "a2-liste-avec-liens", isMobile);
    for (const [name, file] of [
      ["nadia", "a3-en-grace-emails-numero-non-verifie"],
      ["yasmine", "a3-changement-de-formule-ligne-annulee"],
      ["samir", "a3-actif-sans-visio"],
      ["omar", "a3-visio-activee"],
      ["studio", "a3-suspendu-a-la-main"],
      ["cabinet", "a3-essai-nom-et-motif-longs"],
      ["salma", "a3-en-suppression"],
    ] as const) {
      await page.goto(recordPathOf(emailOf(name)));
      await capture(page, file, isMobile);
    }
    await page.goto("/admin/journal");
    await capture(page, "a4-journal", isMobile);
    if (isMobile) {
      await page.setViewportSize({ width: 320, height: 740 });
      for (const [path, file] of [
        [recordPathOf(emailOf("nadia")), "a3-320-police-200"],
        ["/admin/journal", "a4-320-police-200"],
      ] as const) {
        await page.goto(path);
        await enlargeText(page);
        await capture(page, file, isMobile);
      }
    }
  });

  test(
    "fiche avant l'ouverture, journal vide",
    { tag: "@views-off" },
    async ({ page, context, baseURL, isMobile }) => {
      cleanUp();
      createListedProfessional({ name: "Karim Exemple", email: emailOf("karim"), createdDaysAgo: 10 });
      await signInAsAdmin(context, baseURL, notOpenServer());
      await page.goto(recordPathOf(emailOf("karim")));
      await capture(page, "a3-avant-ouverture", isMobile);
      await page.goto("/admin/journal");
      await capture(page, "a4-vide", isMobile);
    },
  );
});
