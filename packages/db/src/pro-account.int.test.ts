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
import { forProfessional } from "./professional-scope";
import { findProfessionalBySlug } from "./public-lookups";
import { uniquePhone } from "./testing";

// Ticket 009 (CA4, CA5, CA6 ter, CA6 quater) : écran P2 côté base, sur la base jetable migrée.
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

/** Lettres seules, pour fabriquer des noms uniques dont on connaît le lien. */
function uniqueWord(): string {
  return uniquePhone()
    .slice("+212".length)
    .replace(/\d/g, (digit) => "abcdefghij"[Number(digit)]!);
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

function profile(displayName: string, declaredPhoneE164 = uniquePhone()) {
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
        data: { name: "", email: `u-${randomUUID()}@example.com`, phoneNumber: uniquePhone() },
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
    const phone = uniquePhone();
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
    const phone = uniquePhone();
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
    const phone = uniquePhone();
    await createUser({ phoneNumber: phone });
    const user = await createUser();
    expect(await isPhoneTakenByAnotherAccount(db, user.id, phone)).toBe(true);
    await expect(saveProfessionalProfile(db, user.id, profile("Sara Ali", phone), random)).rejects.toThrow(
      PhoneTakenError,
    );
    expect(await db.professional.count({ where: { userId: user.id } })).toBe(0);
  });

  it("numéro déclaré par un autre professionnel : refusé", async () => {
    const phone = uniquePhone();
    await saveProfessionalProfile(db, (await createUser()).id, profile("Premier", phone), random);
    const second = await createUser();
    await expect(saveProfessionalProfile(db, second.id, profile("Second", phone), random)).rejects.toThrow(
      PhoneTakenError,
    );
  });

  it("le professionnel qui renvoie P2 avec son propre numéro n'est pas refusé", async () => {
    const phone = uniquePhone();
    const user = await createUser();
    await saveProfessionalProfile(db, user.id, profile("Moi", phone), random);
    expect(await isPhoneTakenByAnotherAccount(db, user.id, phone)).toBe(false);
    const again = await saveProfessionalProfile(db, user.id, profile("Moi encore", phone), random);
    expect(again.professional.displayName).toBe("Moi encore");
  });

  it("son propre numéro prouvé n'est pas « pris par un autre compte »", async () => {
    const phone = uniquePhone();
    const user = await createUser({ phoneNumber: phone });
    expect(await isPhoneTakenByAnotherAccount(db, user.id, phone)).toBe(false);
  });

  it("deux enregistrements simultanés du même numéro : un seul passe, l'autre reçoit PhoneTakenError", async () => {
    const phone = uniquePhone();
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
    const phone = uniquePhone();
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
    const phone = uniquePhone();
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

describe("pendant la mise en route, le lien suit le nom corrigé (ticket 060)", () => {
  const save = (userId: string, name: string) => saveProfessionalProfile(db, userId, profile(name), random);
  const slots = [{ weekday: 1, startLocal: "09:00", endLocal: "12:00", mode: "VIDEO" as const }];
  const storedBy = (userId: string) => db.professional.findUniqueOrThrow({ where: { userId } });

  /** Compte neuf, profil enregistré sur P2 avec ce nom. */
  async function onboard(name: string) {
    const user = await createUser();
    return (await save(user.id, name)).professional;
  }

  it("nom corrigé : lien tiré du nouveau nom, ancienne adresse libérée, autant de fois qu'il faut (CA1)", async () => {
    const word = uniqueWord();
    const { userId, isSlugFollowingName } = await onboard(`Nadia Tasi ${word}`);
    expect(isSlugFollowingName).toBe(true);
    const { professional, isCreated } = await save(userId, `Nadia Tazi ${word}`);
    expect(isCreated).toBe(false);
    expect(professional).toMatchObject({
      displayName: `Nadia Tazi ${word}`,
      slug: `nadia-tazi-${word}`,
      isSlugFollowingName: true,
    });
    expect((await findProfessionalBySlug(db, `nadia-tazi-${word}`))?.displayName).toBe(`Nadia Tazi ${word}`);
    expect(await findProfessionalBySlug(db, `nadia-tasi-${word}`)).toBeNull();
    // Un autre professionnel peut recevoir l'ancienne adresse.
    expect((await onboard(`Nadia Tasi ${word}`)).slug).toBe(`nadia-tasi-${word}`);
    expect((await save(userId, `Salma ${word}`)).professional.slug).toBe(`salma-${word}`);
  });

  it("même début de lien : inchangé, suffixe gardé même si l'adresse sans suffixe s'est libérée (CA2)", async () => {
    const word = uniqueWord();
    const first = await onboard(`Karim ${word}`);
    const second = await onboard(`Karim ${word}`);
    expect(second.slug).toBe(`karim-${word}-2`);
    await save(first.userId, `Autre ${word}`);
    for (const name of [`Karim ${word}`, `Kârim ${word}`, `KARIM ${word}`]) {
      expect((await save(second.userId, name)).professional, name).toMatchObject({
        displayName: name,
        slug: `karim-${word}-2`,
      });
    }
  });

  it("lien voulu déjà pris : suffixe suivant ; son propre lien ne compte pas comme pris (CA3)", async () => {
    const word = uniqueWord();
    await onboard(word);
    const other = await onboard(`Autre ${word}`);
    const numbered = await onboard(`${word} 2`);
    expect(numbered.slug).toBe(`${word}-2`);
    expect((await save(numbered.userId, word)).professional.slug).toBe(`${word}-2`);
    expect((await save(other.userId, word)).professional.slug).toBe(`${word}-3`);
  });

  it("nom sans lettre latine : lien gardé ; d'un nom arabe à un nom latin : lien tiré du nom (CA4)", async () => {
    const word = uniqueWord();
    const arabic = await onboard("نادية التازي");
    expect((await save(arabic.userId, "نادية العلمي")).professional.slug).toBe(arabic.slug);
    expect((await save(arabic.userId, `Nadia ${word}`)).professional.slug).toBe(`nadia-${word}`);
    expect((await save(arabic.userId, "نادية التازي")).professional.slug).toBe(`nadia-${word}`);
  });

  it("créneaux enregistrés : lien figé, même s'ils sont retirés ensuite (CA5)", async () => {
    const word = uniqueWord();
    const { id, userId, slug } = await onboard(`Nadia Tasi ${word}`);
    await forProfessional(db, id).replaceWeeklySchedule({
      appointmentDurationMin: 60,
      availabilities: slots,
    });
    const { professional } = await save(userId, `Nadia Tazi ${word}`);
    expect(professional).toMatchObject({
      displayName: `Nadia Tazi ${word}`,
      slug,
      isSlugFollowingName: false,
    });
    await db.weeklyAvailability.deleteMany({ where: { professionalId: id } });
    expect((await save(userId, `Salma ${word}`)).professional.slug).toBe(slug);
  });

  it("créneaux enregistrés par la version précédente, sans figer : lien inchangé (filet de la migration)", async () => {
    const word = uniqueWord();
    const { id, userId, slug } = await onboard(`Nadia Tasi ${word}`);
    await db.weeklyAvailability.create({ data: { ...slots[0]!, professionalId: id } });
    expect((await save(userId, `Nadia Tazi ${word}`)).professional).toMatchObject({
      slug,
      isSlugFollowingName: true,
    });
  });

  it("compte d'avant la migration, sans créneau : nom corrigé, lien inchangé (CA10)", async () => {
    const user = await createUser();
    const slug = `ancien-${uniqueWord()}`;
    // Insertion sans la colonne, comme la version précédente.
    await db.$executeRaw`
      INSERT INTO "Professional" ("id", "userId", "displayName", "profession", "slug")
      VALUES (${randomUUID()}::uuid, ${user.id}::uuid, 'Ancien', '', ${slug})`;
    expect((await save(user.id, `Nouveau ${uniqueWord()}`)).professional).toMatchObject({
      slug,
      isSlugFollowingName: false,
    });
  });

  it("numéro refusé à la correction : ni nom ni lien changés", async () => {
    const phone = uniquePhone();
    await saveProfessionalProfile(db, (await createUser()).id, profile("Premier", phone), random);
    const before = await onboard(`Nadia ${uniqueWord()}`);
    await expect(saveProfessionalProfile(db, before.userId, profile("Salma", phone), random)).rejects.toThrow(
      PhoneTakenError,
    );
    expect(await storedBy(before.userId)).toEqual(before);
  });

  /** Bloque la ligne du professionnel, lance les opérations dans cet ordre, puis la libère : elles se croisent. */
  async function crossOn(professionalId: string, operations: readonly (() => Promise<unknown>)[]) {
    const pending: Promise<unknown>[] = [];
    await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT 1 FROM "Professional" WHERE "id" = ${professionalId}::uuid FOR UPDATE`;
      for (const operation of operations) {
        const running = operation();
        running.catch(() => undefined);
        pending.push(running);
        await new Promise((resolve) => setTimeout(resolve, 60));
      }
    });
    await Promise.all(pending);
  }

  for (const isNameFirst of [true, false]) {
    const order = isNameFirst ? "nom d'abord" : "nom ensuite";

    it(`nom corrigé pendant l'ouverture de P4 (${order}) : le lien montré est celui de la base, pour toujours (CA9)`, async () => {
      const word = uniqueWord();
      const { id, userId } = await onboard(`Nadia Tasi ${word}`);
      const correct = () => save(userId, `Nadia Tazi ${word}`);
      const shown: string[] = [];
      const show = async () => void shown.push(await forProfessional(db, id).freezeSlug());
      await crossOn(id, isNameFirst ? [correct, show] : [show, correct]);
      expect(await storedBy(userId)).toMatchObject({ displayName: `Nadia Tazi ${word}`, slug: shown[0] });
      expect((await save(userId, `Salma ${word}`)).professional.slug).toBe(shown[0]);
    });

    it(`nom corrigé pendant l'enregistrement des créneaux (${order}) : sans erreur, puis lien figé (CA9)`, async () => {
      const word = uniqueWord();
      const { id, userId } = await onboard(`Nadia Tasi ${word}`);
      const correct = () => save(userId, `Nadia Tazi ${word}`);
      const saveSlots = () =>
        forProfessional(db, id).replaceWeeklySchedule({ appointmentDurationMin: 60, availabilities: slots });
      await crossOn(id, isNameFirst ? [correct, saveSlots] : [saveSlots, correct]);
      const after = await storedBy(userId);
      expect(after).toMatchObject({ displayName: `Nadia Tazi ${word}`, isSlugFollowingName: false });
      expect([`nadia-tasi-${word}`, `nadia-tazi-${word}`]).toContain(after.slug);
      expect((await save(userId, `Salma ${word}`)).professional.slug).toBe(after.slug);
    });
  }

  it("deux corrections simultanées : nom et lien viennent du même envoi (CA9)", async () => {
    const word = uniqueWord();
    const { id, userId } = await onboard(`Nadia Tasi ${word}`);
    await crossOn(id, [() => save(userId, `Salma ${word}`), () => save(userId, `Karim ${word}`)]);
    const { displayName, slug } = await storedBy(userId);
    expect([
      [`Salma ${word}`, `salma-${word}`],
      [`Karim ${word}`, `karim-${word}`],
    ]).toContainEqual([displayName, slug]);
  });

  it("deux professionnels vers le même lien au même instant : deux liens différents, sans erreur (CA9)", async () => {
    for (let round = 0; round < 5; round += 1) {
      const word = uniqueWord();
      const [first, second] = [await onboard(`Un ${word}`), await onboard(`Deux ${word}`)];
      const saved = await Promise.all([first, second].map(({ userId }) => save(userId, `Nadia ${word}`)));
      expect(saved.map(({ professional }) => professional.slug).sort()).toEqual([
        `nadia-${word}`,
        `nadia-${word}-2`,
      ]);
    }
  });
});
