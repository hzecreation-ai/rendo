import { randomInt, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PRO_MOBILE_E164_PATTERN, parseProMobile } from "@rdv/domain";
import { afterAll, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import { PhoneTakenError } from "./errors";
import {
  clearDeclaredPhone,
  findProAccountByUserId,
  isPhoneTakenByAnotherAccount,
  saveProfessionalProfile,
} from "./pro-account";
import { findProfessionalBySlug } from "./public-lookups";

// Ticket 009 (CA4, CA5, CA6 ter, CA6 quater) : écran P2 côté base, sur la base jetable migrée.
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

/** Mobile marocain fictif, différent à chaque appel (les tests partagent la même base). */
function uniqueMobile(): string {
  return `+2126${String(randomInt(10_000_000, 99_999_999))}`;
}

/** Lettres seules, pour fabriquer des noms uniques dont on connaît le lien. */
function uniqueWord(): string {
  return randomUUID()
    .replace(/[^a-f]/g, "")
    .slice(0, 8)
    .padEnd(8, "x");
}

async function createUser(overrides: { phoneNumber?: string } = {}) {
  return db.user.create({
    data: {
      name: "",
      email: `pro-${randomUUID()}@example.com`,
      emailVerified: true,
      ...(overrides.phoneNumber ? { phoneNumber: overrides.phoneNumber, phoneNumberVerified: true } : {}),
    },
  });
}

const random = (size: number) => randomInt(size);

function profile(displayName: string, declaredPhoneE164 = uniqueMobile()) {
  return { displayName, profession: "Coach", declaredPhoneE164, locale: "ar" as const };
}

describe("contraintes de la base (CA6 quater)", () => {
  it("les quatre contraintes CHECK existent", async () => {
    const rows = await db.$queryRaw<{ conname: string }[]>`
      SELECT conname FROM pg_constraint WHERE contype = 'c' AND conname IN (
        'Professional_declaredPhoneE164_format_check', 'User_phoneNumber_verified_check',
        'User_phoneNumber_format_check', 'User_email_normalized_check')`;
    expect(rows.map((row) => row.conname).sort()).toEqual([
      "Professional_declaredPhoneE164_format_check",
      "User_email_normalized_check",
      "User_phoneNumber_format_check",
      "User_phoneNumber_verified_check",
    ]);
  });

  it("numéro déclaré : seul un mobile marocain au format international est accepté", async () => {
    const user = await createUser();
    for (const wrong of ["0612345678", "+212522123456", "+33612345678", "+21261234567"]) {
      await expect(
        db.professional.create({
          data: {
            userId: user.id,
            displayName: "X",
            profession: "",
            slug: `t-${randomUUID()}`,
            declaredPhoneE164: wrong,
          },
        }),
        wrong,
      ).rejects.toThrow();
    }
  });

  it("numéro déclaré : même règle dans le domaine et dans la contrainte CHECK (ajout QA)", async () => {
    const [row] = await db.$queryRaw<{ definition: string }[]>`
      SELECT pg_get_constraintdef(oid) AS definition FROM pg_constraint
      WHERE conname = 'Professional_declaredPhoneE164_format_check'`;
    // Les vingt blocs 060 à 079, acceptés par `parseProMobile`, passent la contrainte telle qu'elle est en base.
    const accepted = Array.from({ length: 20 }, (_, block) => parseProMobile(`0${60 + block}1234567`));
    const phones = accepted.map((result) => (result.ok ? result.e164 : "refusé"));
    const definition = row?.definition ?? "";
    const pattern = /'(.+)'::text\)*$/.exec(definition)?.[1] ?? "";
    expect(pattern).toBe(PRO_MOBILE_E164_PATTERN.source);
    const [{ count } = { count: 0 }] = await db.$queryRawUnsafe<{ count: number }[]>(
      `SELECT count(*)::int AS count FROM unnest($1::text[]) AS phone WHERE phone ~ $2`,
      phones,
      pattern,
    );
    expect(count).toBe(20);
  });

  it("numéro de connexion : refusé s'il n'est pas vérifié, ou pas au format E.164", async () => {
    await expect(
      db.user.create({
        data: { name: "", email: `u-${randomUUID()}@example.com`, phoneNumber: uniqueMobile() },
      }),
    ).rejects.toThrow();
    await expect(
      db.user.create({
        data: {
          name: "",
          email: `u-${randomUUID()}@example.com`,
          phoneNumber: "0612345678",
          phoneNumberVerified: true,
        },
      }),
    ).rejects.toThrow();
  });

  it("migration : deux adresses identiques à la casse près l'arrêtent avec un message clair", async () => {
    const migration = readFileSync(
      path.resolve(
        import.meta.dirname,
        "../prisma/migrations/20261215140000_declared_phone_and_identifier_checks/migration.sql",
      ),
      "utf8",
    );
    const guard = /DO \$\$[\s\S]*?END \$\$;/.exec(migration)?.[0];
    expect(guard).toBeDefined();
    const local = `double-${randomUUID()}`;
    // Tout est annulé à la fin : la base partagée par les tests n'est pas modifiée.
    const outcome = await db
      .$transaction(async (tx) => {
        await tx.$executeRawUnsafe(`ALTER TABLE "User" DROP CONSTRAINT "User_email_normalized_check"`);
        await tx.$executeRawUnsafe(
          `INSERT INTO "User" ("id", "name", "email") VALUES (gen_random_uuid(), '', '${local}@example.com'), ` +
            `(gen_random_uuid(), '', ' ${local.toUpperCase()}@Example.com')`,
        );
        await tx.$executeRawUnsafe(guard!);
        return "aucune erreur";
      })
      .catch((error: unknown) => String(error instanceof Error ? error.message : error));
    expect(outcome).toContain("Migration du ticket 009 arrêtée");
    expect(outcome).toContain(`${local}@example.com`);
    const rows = await db.$queryRaw<{ conname: string }[]>`
      SELECT conname FROM pg_constraint WHERE conname = 'User_email_normalized_check'`;
    expect(rows).toHaveLength(1);
  });

  it("adresse e-mail : refusée avec des majuscules ou des espaces autour", async () => {
    for (const email of [`Pro-${randomUUID()}@example.com`, ` pro-${randomUUID()}@example.com`]) {
      await expect(db.user.create({ data: { name: "", email } }), email).rejects.toThrow();
    }
  });
});

describe("création du profil sur P2 (CA4, CA5)", () => {
  it("crée le profil avec son lien, Casablanca, Argile et la langue de l'interface ; numéro seulement déclaré", async () => {
    const user = await createUser();
    const word = uniqueWord();
    const phone = uniqueMobile();
    const { professional, isCreated } = await saveProfessionalProfile(
      db,
      user.id,
      profile(`Nadïa ${word}`, phone),
      random,
    );
    expect(isCreated).toBe(true);
    expect(professional).toMatchObject({
      displayName: `Nadïa ${word}`,
      slug: `nadia-${word}`,
      timeZone: "Africa/Casablanca",
      theme: "CLAY",
      locale: "ar",
      declaredPhoneE164: phone,
    });
    // Déclaré, jamais prouvé : la connexion par WhatsApp ne lit que `User.phoneNumber`, qui reste vide.
    const after = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(after.phoneNumber).toBeNull();
    expect(after.phoneNumberVerified).not.toBe(true);
  });

  it("collision : suffixe -2 puis -3", async () => {
    const name = `Karim ${uniqueWord()}`;
    const slugs = [];
    for (let i = 0; i < 3; i += 1) {
      const user = await createUser();
      slugs.push((await saveProfessionalProfile(db, user.id, profile(name), random)).professional.slug);
    }
    const base = slugs[0];
    expect(slugs).toEqual([base, `${base}-2`, `${base}-3`]);
  });

  it("nom écrit en arabe : lien court tiré au hasard", async () => {
    const user = await createUser();
    const { professional } = await saveProfessionalProfile(db, user.id, profile("نادية التازي"), random);
    expect(professional.slug).toMatch(/^[a-z][a-z2-9]{7}$/);
  });

  it("mot réservé : jamais donné tel quel", async () => {
    const user = await createUser();
    const { professional } = await saveProfessionalProfile(db, user.id, profile("Pro"), random);
    expect(professional.slug).not.toBe("pro");
    expect(professional.slug).toMatch(/^pro-\d+$/);
  });

  it("profil déjà là sans numéro : mis à jour, le lien ne change pas", async () => {
    const user = await createUser();
    const slug = `ancien-${uniqueWord()}`;
    await db.professional.create({ data: { userId: user.id, displayName: "Ancien", profession: "", slug } });
    const phone = uniqueMobile();
    const { professional, isCreated } = await saveProfessionalProfile(
      db,
      user.id,
      profile("Nouveau nom", phone),
      random,
    );
    expect(isCreated).toBe(false);
    expect(professional).toMatchObject({ slug, displayName: "Nouveau nom", declaredPhoneE164: phone });
  });
});

describe("unicité du numéro (CA6 ter)", () => {
  it("numéro prouvé par un autre compte : refusé", async () => {
    const phone = uniqueMobile();
    await createUser({ phoneNumber: phone });
    const user = await createUser();
    expect(await isPhoneTakenByAnotherAccount(db, user.id, phone)).toBe(true);
    await expect(saveProfessionalProfile(db, user.id, profile("Sara Ali", phone), random)).rejects.toThrow(
      PhoneTakenError,
    );
    expect(await db.professional.count({ where: { userId: user.id } })).toBe(0);
  });

  it("numéro déclaré par un autre professionnel : refusé", async () => {
    const phone = uniqueMobile();
    await saveProfessionalProfile(db, (await createUser()).id, profile("Premier", phone), random);
    const second = await createUser();
    await expect(saveProfessionalProfile(db, second.id, profile("Second", phone), random)).rejects.toThrow(
      PhoneTakenError,
    );
  });

  it("le professionnel qui renvoie P2 avec son propre numéro n'est pas refusé", async () => {
    const phone = uniqueMobile();
    const user = await createUser();
    await saveProfessionalProfile(db, user.id, profile("Moi", phone), random);
    expect(await isPhoneTakenByAnotherAccount(db, user.id, phone)).toBe(false);
    const again = await saveProfessionalProfile(db, user.id, profile("Moi encore", phone), random);
    expect(again.professional.displayName).toBe("Moi encore");
  });

  it("son propre numéro prouvé n'est pas « pris par un autre compte »", async () => {
    const phone = uniqueMobile();
    const user = await createUser({ phoneNumber: phone });
    expect(await isPhoneTakenByAnotherAccount(db, user.id, phone)).toBe(false);
  });

  it("deux enregistrements simultanés du même numéro : un seul passe, l'autre reçoit PhoneTakenError", async () => {
    const phone = uniqueMobile();
    const [first, second] = [await createUser(), await createUser()];
    const results = await Promise.allSettled([
      saveProfessionalProfile(db, first.id, profile("Un", phone), random),
      saveProfessionalProfile(db, second.id, profile("Deux", phone), random),
    ]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    const rejected = results.filter((result) => result.status === "rejected");
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(PhoneTakenError);
    expect(await db.professional.count({ where: { declaredPhoneE164: phone } })).toBe(1);
  });
});

describe("lectures", () => {
  it("compte du professionnel : adresse prouvée, numéro prouvé, profil", async () => {
    const phone = uniqueMobile();
    const user = await createUser({ phoneNumber: phone });
    expect(await findProAccountByUserId(db, user.id)).toEqual({
      userName: "",
      hasProvenEmail: true,
      hasProvenPhone: true,
      provenPhoneE164: phone,
      professional: null,
    });
    expect(await findProAccountByUserId(db, "pas-un-uuid")).toBeNull();
    expect(await findProAccountByUserId(db, randomUUID())).toBeNull();
  });

  it("la page du lien ne reçoit jamais le numéro déclaré (CA6 ter)", async () => {
    const user = await createUser();
    const { professional } = await saveProfessionalProfile(
      db,
      user.id,
      profile(`Lien ${uniqueWord()}`),
      random,
    );
    const seen = await findProfessionalBySlug(db, professional.slug);
    expect(seen?.displayName).toBe(professional.displayName);
    expect(seen).not.toHaveProperty("declaredPhoneE164");
    expect(JSON.stringify(seen)).not.toContain(professional.declaredPhoneE164 ?? "absent");
  });
});

describe("P2 avec la preuve du numéro (ticket 040-a)", () => {
  it("sans numéro : nom, métier et lien enregistrés ; aucun contrôle « déjà pris » ; numéro déclaré gardé", async () => {
    const phone = uniqueMobile();
    await saveProfessionalProfile(db, (await createUser()).id, profile("Autre", phone), random);
    const user = await createUser();
    const { displayName, profession, locale } = profile("Nadia Sans Numéro");
    const { professional } = await saveProfessionalProfile(
      db,
      user.id,
      { displayName, profession, locale },
      random,
    );
    expect(professional).toMatchObject({ displayName: "Nadia Sans Numéro", declaredPhoneE164: null });
    expect(professional.slug).not.toBe("");

    await saveProfessionalProfile(db, user.id, profile("Nadia"), random);
    const again = await saveProfessionalProfile(
      db,
      user.id,
      { displayName: "Nadia B", profession, locale },
      random,
    );
    expect(again.professional.declaredPhoneE164).not.toBeNull();
  });

  it("clearDeclaredPhone : efface le numéro déclaré de ce compte seulement", async () => {
    const mine = await createUser();
    const other = await createUser();
    await saveProfessionalProfile(db, mine.id, profile("Moi"), random);
    await saveProfessionalProfile(db, other.id, profile("Autre"), random);
    await clearDeclaredPhone(db, mine.id);
    expect(
      (await db.professional.findUniqueOrThrow({ where: { userId: mine.id } })).declaredPhoneE164,
    ).toBeNull();
    expect(
      (await db.professional.findUniqueOrThrow({ where: { userId: other.id } })).declaredPhoneE164,
    ).not.toBeNull();
    await expect(clearDeclaredPhone(db, "pas-un-uuid")).resolves.toBeUndefined();
  });
});
