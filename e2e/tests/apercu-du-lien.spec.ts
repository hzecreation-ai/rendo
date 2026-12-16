import { randomUUID } from "node:crypto";
import { type APIRequestContext, expect, test } from "@playwright/test";
import { runSql } from "./helpers/database";

// Ticket 017 : aperçu du lien du professionnel collé dans WhatsApp, Instagram… (CA1 à CA4, CA6).
// Les robots des messageries ne lisent que le HTML : chaque test demande la page comme eux.

const ROBOTS = {
  WhatsApp: "WhatsApp/2.23.20.0 A",
  Meta: "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
} as const;
/** Le `<head>` doit se trouver dans les 300 premiers Ko du HTML (page « Link Previews » de Meta, lue le 2026-12-15). */
const MAX_HEAD_END = 300 * 1024;
const MAX_IMAGE_BYTES = 300 * 1024;
const VERSIONED_IMAGE = /^\/api\/apercu\/[a-z0-9-]+\/[0-9a-f]{10}$/;

const DEMO = {
  salma: {
    slug: "demo-salma",
    title: "Salma Idrissi · Prendre rendez-vous",
    description: "Professeure de mathématiques. Choisissez votre créneau et réservez en ligne.",
    alt: "Initiales de Salma Idrissi aux couleurs de sa page",
    locale: "fr_MA",
  },
  yasmine: {
    slug: "demo-yasmine",
    title: "ياسمين التازي · حجز موعد",
    description: "مستشارة في التوجيه الدراسي. اختاروا موعدكم واحجزوا عبر الإنترنت.",
    alt: "الأحرف الأولى من اسم ياسمين التازي بألوان صفحة الحجز",
    locale: "ar_MA",
  },
} as const;

function decodeEntities(text: string): string {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

interface RobotView {
  status: number;
  headEnd: number;
  /** Balises `og:*` du `<head>` seulement. */
  tags: Map<string, string[]>;
}

/** La page telle qu'un robot de messagerie la reçoit, avec les balises `og:*` lues dans le `<head>`. */
async function readAsRobot(
  request: APIRequestContext,
  path: string,
  userAgent: string = ROBOTS.WhatsApp,
  cookie?: string,
): Promise<RobotView> {
  const response = await request.get(path, {
    headers: { "User-Agent": userAgent, ...(cookie ? { Cookie: cookie } : {}) },
  });
  const html = await response.text();
  const headEnd = Buffer.byteLength(html.slice(0, html.indexOf("</head>")), "utf8");
  const head = html.slice(html.indexOf("<head"), html.indexOf("</head>"));
  const tags = new Map<string, string[]>();
  for (const match of head.matchAll(/<meta property="(og:[^"]+)" content="([^"]*)"/g)) {
    tags.set(match[1]!, [...(tags.get(match[1]!) ?? []), decodeEntities(match[2]!)]);
  }
  return { status: response.status(), headEnd: html.includes("</head>") ? headEnd : -1, tags };
}

function tag(view: RobotView, name: string): string | undefined {
  return view.tags.get(name)?.[0];
}

/** Professionnel fictif créé pour un test (lien unique : les projets de test partagent la base). */
function createProfessional(options: {
  displayName: string;
  profession: string;
  theme?: "CLAY" | "NIGHT_SAFFRON" | "INK";
  locale?: "fr" | "ar";
  isBeingDeleted?: boolean;
}): string {
  const slug = `apercu-${randomUUID().slice(0, 8)}`;
  runSql(
    `WITH u AS (INSERT INTO "User" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt") ` +
      `VALUES (gen_random_uuid(), '${options.displayName}', '${slug}@example.com', true, now(), now()) RETURNING "id") ` +
      `INSERT INTO "Professional" ("id", "userId", "displayName", "profession", "slug", "theme", "locale", "deletionRequestedAt") ` +
      `SELECT gen_random_uuid(), "id", '${options.displayName}', '${options.profession}', '${slug}', ` +
      `'${options.theme ?? "CLAY"}', '${options.locale ?? "fr"}', ${options.isBeingDeleted ? "now()" : "NULL"} FROM u;`,
  );
  return slug;
}

/** Taille d'un PNG, lue dans son en-tête. */
function pngSize(body: Buffer): { width: number; height: number } {
  expect(body.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  return { width: body.readUInt32BE(16), height: body.readUInt32BE(20) };
}

test.describe("aperçu du lien d'un professionnel (ticket 017)", () => {
  for (const [robot, userAgent] of Object.entries(ROBOTS)) {
    test(`${robot} : balises og dans le <head>, dans les 300 premiers Ko (CA1)`, async ({ request }) => {
      const view = await readAsRobot(request, `/${DEMO.salma.slug}`, userAgent);
      expect(view.status).toBe(200);
      expect(view.headEnd).toBeGreaterThan(0);
      expect(view.headEnd).toBeLessThan(MAX_HEAD_END);
      expect(tag(view, "og:title")).toBe(DEMO.salma.title);
      expect(tag(view, "og:description")).toBe(DEMO.salma.description);
      expect(tag(view, "og:site_name")).toBe("Rendo");
      expect(tag(view, "og:locale")).toBe(DEMO.salma.locale);
      expect(tag(view, "og:type")).toBe("website");
      expect(new URL(tag(view, "og:url")!).pathname).toBe(`/${DEMO.salma.slug}`);
      expect(new URL(tag(view, "og:url")!).search).toBe("");
      const image = new URL(tag(view, "og:image")!);
      expect(image.pathname).toMatch(VERSIONED_IMAGE);
      expect(image.search).toBe("");
      expect(tag(view, "og:image:width")).toBe("1200");
      expect(tag(view, "og:image:height")).toBe("630");
      expect(tag(view, "og:image:type")).toBe("image/png");
      expect(tag(view, "og:image:alt")).toBe(DEMO.salma.alt);
    });
  }

  test("dans la langue du professionnel, quelle que soit celle du visiteur (CA1)", async ({ request }) => {
    for (const cookie of [undefined, "NEXT_LOCALE=ar", "NEXT_LOCALE=fr"]) {
      const salma = await readAsRobot(request, `/${DEMO.salma.slug}`, ROBOTS.WhatsApp, cookie);
      expect(tag(salma, "og:title"), `${cookie}`).toBe(DEMO.salma.title);
      const yasmine = await readAsRobot(request, `/${DEMO.yasmine.slug}`, ROBOTS.WhatsApp, cookie);
      expect(tag(yasmine, "og:title"), `${cookie}`).toBe(DEMO.yasmine.title);
      expect(tag(yasmine, "og:description")).toBe(DEMO.yasmine.description);
      expect(tag(yasmine, "og:image:alt")).toBe(DEMO.yasmine.alt);
      expect(tag(yasmine, "og:locale")).toBe(DEMO.yasmine.locale);
      expect(tag(yasmine, "og:site_name")).toBe("Rendo");
    }
  });

  test("sans métier, ou métier qui finit par un point : phrase sans point en trop (CA1)", async ({
    request,
  }) => {
    const withoutJob = createProfessional({ displayName: "Nadia", profession: "" });
    expect(tag(await readAsRobot(request, `/${withoutJob}`), "og:description")).toBe(
      "Choisissez votre créneau et réservez en ligne.",
    );
    const withPeriod = createProfessional({ displayName: "Nadia Tazi", profession: "Coach sportif." });
    expect(tag(await readAsRobot(request, `/${withPeriod}`), "og:description")).toBe(
      "Coach sportif. Choisissez votre créneau et réservez en ligne.",
    );
    const arabicWithoutJob = createProfessional({
      displayName: "نادية التازي",
      profession: "",
      locale: "ar",
    });
    expect(tag(await readAsRobot(request, `/${arabicWithoutJob}`), "og:description")).toBe(
      "اختاروا موعدكم واحجزوا عبر الإنترنت.",
    );
  });

  test("l'adresse de l'image change avec le thème et le nom (CA2 quinquies)", async ({ request }) => {
    const slug = createProfessional({ displayName: "Nadia Tazi", profession: "Coach" });
    const imageOf = async () => tag(await readAsRobot(request, `/${slug}`), "og:image");
    const first = await imageOf();
    expect(await imageOf()).toBe(first);
    runSql(`UPDATE "Professional" SET "theme" = 'INK' WHERE "slug" = '${slug}';`);
    const afterTheme = await imageOf();
    expect(afterTheme).not.toBe(first);
    runSql(`UPDATE "Professional" SET "displayName" = 'Nadia T.' WHERE "slug" = '${slug}';`);
    expect(await imageOf()).not.toBe(afterTheme);
  });

  for (const slug of ["demo-salma", "demo-karim", "demo-yasmine"]) {
    test(`${slug} : image PNG de 1200 × 630 sous 300 Ko (CA2, CA6)`, async ({ request }) => {
      const image = new URL(tag(await readAsRobot(request, `/${slug}`), "og:image")!);
      const response = await request.get(image.pathname);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toBe("image/png");
      const body = await response.body();
      expect(pngSize(body)).toEqual({ width: 1200, height: 630 });
      expect(body.byteLength).toBeLessThanOrEqual(MAX_IMAGE_BYTES);
    });
  }

  test("adresse à jour : gardée un an ; ancienne version : image actuelle, cinq minutes", async ({
    request,
  }) => {
    const image = new URL(tag(await readAsRobot(request, `/${DEMO.salma.slug}`), "og:image")!);
    const current = await request.get(image.pathname);
    expect(current.headers()["cache-control"]).toBe("public, max-age=31536000, immutable");
    const stale = await request.get(`/api/apercu/${DEMO.salma.slug}/0000000000`);
    expect(stale.status()).toBe(200);
    expect(stale.headers()["cache-control"]).toBe("public, max-age=300");
    expect(pngSize(await stale.body())).toEqual({ width: 1200, height: 630 });
  });

  test("lien inconnu ou compte en suppression : aperçu générique, image 404 (CA3)", async ({ request }) => {
    const deleting = createProfessional({
      displayName: "Nadia Tazi",
      profession: "Coach",
      isBeingDeleted: true,
    });
    for (const slug of [`inconnu-${randomUUID().slice(0, 8)}`, deleting]) {
      const view = await readAsRobot(request, `/${slug}`);
      expect(view.status, slug).toBe(404);
      expect(tag(view, "og:title")).toBe("Rendo");
      expect(tag(view, "og:description")).toBe(
        "Que vous soyez prof, coach ou autre, gérez tous vos rendez-vous clients en un seul endroit.",
      );
      expect(tag(view, "og:image:alt")).toBe("Logo de Rendo");
      expect(new URL(tag(view, "og:image")!).pathname).toBe("/api/apercu/rendo");
      expect(JSON.stringify([...view.tags])).not.toMatch(/Nadia|Tazi/);
      expect((await request.get(`/api/apercu/${slug}/0000000000`)).status()).toBe(404);
    }
    const generic = await request.get("/api/apercu/rendo");
    expect(generic.status()).toBe(200);
    expect(generic.headers()["content-type"]).toBe("image/png");
    // Revue + QA du 2026-12-16 : image fixe, gardée un jour par les messageries.
    expect(generic.headers()["cache-control"]).toBe("public, max-age=86400");
    expect(pngSize(await generic.body())).toEqual({ width: 1200, height: 630 });
  });

  test("aucune donnée de client ni numéro dans les balises (CA4)", async ({ request }) => {
    // Clients du jeu de démonstration de Salma Idrissi (packages/db/src/demo-data.ts).
    const view = await readAsRobot(request, `/${DEMO.salma.slug}`);
    const text = JSON.stringify([...view.tags]);
    expect(text).not.toMatch(/Omar|Benjelloun|Ilyas|Chraibi|Léa|Martin|\+212|\+33|06\d{8}/);
  });
});
