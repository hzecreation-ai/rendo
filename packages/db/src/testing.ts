// Aides pour les tests d'intégration (importées par `@rdv/db/testing`, jamais par le code de production).
import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import path from "node:path";
import {
  type SubscriptionMonths,
  type SubscriptionStatus,
  getReactivationEffectKey,
  getShownEffectKey,
  previewExtension,
  previewPayment,
  previewReactivation,
  previewSuspension,
  previewVideoActivation,
  previewVoidLastEntry,
} from "@rdv/domain";
import {
  type AdminActionContext,
  type AdminProfessionalRecord,
  type AdminScope,
  type EntryToVoid,
  type NewExtension,
  type NewPayment,
  type NewSuspension,
  type NewVideoActivation,
  forAdmin,
} from "./admin-scope";
import { createDbClient, type DbClient } from "./client";
import type { Prisma, Professional } from "./generated/prisma/client";
import type { SubscriptionOpening } from "./subscription-facts";

/**
 * Base des tests d'intégration : la base `rdv_test` du service `db` de docker-compose.yml.
 * Identifiants locaux du conteneur de développement, pas un secret ; la CI peut les remplacer
 * par la variable TEST_DATABASE_URL (une variable vide compte comme absente).
 */
export const testDatabaseUrl =
  process.env.TEST_DATABASE_URL || "postgresql://rdv:rdv@localhost:5433/rdv_test";

/** Adresse d'une base qui ne répond pas (port fermé), pour tester les cas d'erreur. */
export const unreachableDatabaseUrl = "postgresql://rdv:rdv@127.0.0.1:1/rdv_test";

/** Nom des bases jetables créées par les tests ; jamais celui d'une vraie base. */
const DISPOSABLE_DATABASE_PREFIX = "rdv_test_run_";
const DISPOSABLE_DATABASE_NAME = /^rdv_test_run_[0-9a-z_]+$/;

const packageRoot = path.resolve(import.meta.dirname, "..");

/** Adresse de la même instance PostgreSQL que `serverUrl`, mais sur la base `databaseName`. */
function withDatabaseName(serverUrl: string, databaseName: string): string {
  const url = new URL(serverUrl);
  url.pathname = `/${databaseName}`;
  return url.toString();
}

/**
 * Crée une base vide et y applique toutes les migrations (`prisma migrate deploy`), comme le fera
 * le déploiement. Une base par lancement de tests : plusieurs worktrees peuvent tester en même temps
 * sur le même PostgreSQL sans se gêner. Renvoie l'adresse de la base.
 */
export async function createMigratedTestDatabase(serverUrl: string = testDatabaseUrl): Promise<string> {
  const databaseName = `${DISPOSABLE_DATABASE_PREFIX}${Date.now()}_${randomBytes(4).toString("hex")}`;
  const admin = createDbClient(serverUrl);
  try {
    // Nom fabriqué ici (lettres, chiffres, soulignés) : aucune donnée extérieure dans la requête.
    await admin.$executeRawUnsafe(`CREATE DATABASE "${databaseName}"`);
  } finally {
    await admin.$disconnect();
  }

  const databaseUrl = withDatabaseName(serverUrl, databaseName);
  const prismaCli = createRequire(import.meta.url).resolve("prisma/build/index.js");
  try {
    execFileSync(process.execPath, [prismaCli, "migrate", "deploy"], {
      cwd: packageRoot,
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: "pipe",
    });
  } catch (error) {
    // L'appelant ne connaît pas encore le nom de cette base : elle resterait sur le serveur partagé.
    await dropTestDatabase(databaseUrl, serverUrl);
    throw error;
  }
  return databaseUrl;
}

let issuedPhones = 0;

/**
 * Mobile marocain fictif (068 …), unique par construction dans un lancement (BUG-060) : les fichiers de tests
 * partagent la base, et un numéro tiré au hasard finit par ressortir. Trois chiffres viennent du numéro que Vitest
 * donne à chaque fichier d'un lancement (`VITEST_WORKER_ID`), quatre d'un compteur propre au fichier. Les numéros fixes des tests
 * n'utilisent pas le préfixe 068.
 */
export function uniquePhone(): string {
  const file = Number(process.env.VITEST_WORKER_ID);
  if (!Number.isInteger(file) || file < 1 || file > 999 || issuedPhones > 9_999) {
    throw new Error("Plus de numéro de test unique : élargir uniquePhone (packages/db/src/testing.ts).");
  }
  return `+21268${String(file).padStart(3, "0")}${String(issuedPhones++).padStart(4, "0")}`;
}

/** Professionnel fictif et son compte, avec des valeurs uniques (les tests partagent la même base). */
export async function createTestProfessional(
  db: DbClient,
  overrides: Partial<Pick<Professional, "displayName" | "profession" | "slug">> = {},
): Promise<Professional> {
  const unique = randomUUID();
  const user = await db.user.create({
    data: { name: overrides.displayName ?? "Professionnel test", email: `pro-${unique}@example.com` },
  });
  return db.professional.create({
    data: {
      userId: user.id,
      displayName: overrides.displayName ?? "Professionnel test",
      profession: overrides.profession ?? "Coach",
      slug: overrides.slug ?? `test-${unique}`,
    },
  });
}

/** Rendez-vous fictif d'une heure, sans passer par la couche d'accès (pour préparer un test). */
export function testAppointmentData(
  professionalId: string,
  clientId: string,
  startsAt: Date,
  durationMin = 60,
): Prisma.AppointmentUncheckedCreateInput {
  return {
    professionalId,
    clientId,
    startsAt,
    endsAt: new Date(startsAt.getTime() + durationMin * 60 * 1000),
    mode: "VIDEO",
    bookedName: "Client test",
  };
}

/** Paiement fictif d'un mois avec visio, à noter tel quel ou à modifier (ticket 059-b). */
export function testPaymentData(
  professionalId: string,
  overrides: Partial<Prisma.SubscriptionEntryUncheckedCreateInput> = {},
): Prisma.SubscriptionEntryUncheckedCreateInput {
  return {
    professionalId,
    kind: "PAYMENT",
    submissionKey: randomUUID(),
    plan: "WITH_VIDEO",
    months: 1,
    amountCentimes: 12_345,
    currency: "MAD",
    method: "CASH",
    receivedOn: new Date("2030-05-02T00:00:00Z"),
    ...overrides,
  };
}

/** Prolongation fictive de dix jours (ticket 059-b). */
export function testExtensionData(
  professionalId: string,
  overrides: Partial<Prisma.SubscriptionEntryUncheckedCreateInput> = {},
): Prisma.SubscriptionEntryUncheckedCreateInput {
  return {
    professionalId,
    kind: "EXTENSION",
    submissionKey: randomUUID(),
    days: 10,
    reason: "Geste commercial",
    ...overrides,
  };
}

/** Activation fictive de la visio en cours de période (ticket 059-b). */
export function testVideoActivationData(
  professionalId: string,
  overrides: Partial<Prisma.SubscriptionEntryUncheckedCreateInput> = {},
): Prisma.SubscriptionEntryUncheckedCreateInput {
  return {
    professionalId,
    kind: "VIDEO_ACTIVATED",
    submissionKey: randomUUID(),
    reason: "Complément réglé",
    ...overrides,
  };
}

/** Réglages absents : l'abonnement n'est pas ouvert, comme aujourd'hui (ticket 059-e). */
export const SUBSCRIPTION_NOT_OPEN: SubscriptionOpening = { isOpen: false };

/** Abonnement ouvert depuis le 1er décembre 2026 (ticket 059-e). */
export const SUBSCRIPTION_OPEN: SubscriptionOpening = { isOpen: true, startsOn: Date.UTC(2026, 11, 1) };

/** Suspension à la main, en cours (ticket 059-e). */
export async function suspendTestProfessional(
  db: Pick<DbClient, "subscriptionSuspension">,
  professionalId: string,
): Promise<void> {
  await db.subscriptionSuspension.create({ data: { professionalId, reason: "Test" } });
}

/**
 * Rend l'abonnement **illisible** (tables renommées) le temps de `run` : tout ce qui y réussit ne lit ni le registre
 * ni les suspensions (ticket 059-e, CA6 et CA10). **Base jetable seulement**, sans autre test en même temps.
 */
export async function withoutSubscriptionTables<T>(db: DbClient, run: () => Promise<T>): Promise<T> {
  await db.$executeRawUnsafe('ALTER TABLE "SubscriptionEntry" RENAME TO "HiddenSubscriptionEntry"');
  await db.$executeRawUnsafe('ALTER TABLE "SubscriptionSuspension" RENAME TO "HiddenSubscriptionSuspension"');
  try {
    return await run();
  } finally {
    await db.$executeRawUnsafe('ALTER TABLE "HiddenSubscriptionEntry" RENAME TO "SubscriptionEntry"');
    await db.$executeRawUnsafe(
      'ALTER TABLE "HiddenSubscriptionSuspension" RENAME TO "SubscriptionSuspension"',
    );
  }
}

type Unshown<T> = Omit<T, "shownEffect">;

/** Effet qu'un écran ouvert maintenant montrerait pour ce paiement (ticket 059-m, CA9). */
export async function readShownPaymentEffect(
  db: DbClient,
  context: AdminActionContext,
  professionalId: string,
  payment: Unshown<NewPayment>,
): Promise<string> {
  // Une durée refusée (test des saisies) ne se montre pas, mais le refus vient avant la comparaison.
  const months = payment.months as SubscriptionMonths;
  return readShownEffect(forAdmin(db), context, professionalId, ({ facts }) =>
    previewPayment(facts, { ...payment, months }, context.now),
  );
}

/** Même chose pour l'annulation de la dernière ligne. */
export async function readShownVoidEffect(
  db: DbClient,
  context: AdminActionContext,
  professionalId: string,
): Promise<string> {
  return readShownEffect(forAdmin(db), context, professionalId, ({ facts }) =>
    previewVoidLastEntry(facts, context.now),
  );
}

/** Même chose pour une suspension à la main (ticket 059-n). */
export async function readShownSuspensionEffect(
  db: DbClient,
  context: AdminActionContext,
  professionalId: string,
): Promise<string> {
  return readShownEffect(forAdmin(db), context, professionalId, ({ facts }) =>
    previewSuspension(facts, context.now),
  );
}

/** Même chose pour une réactivation. */
export async function readShownReactivationEffect(
  db: DbClient,
  context: AdminActionContext,
  professionalId: string,
): Promise<string> {
  return readShownEffect(
    forAdmin(db),
    context,
    professionalId,
    ({ facts }) => previewReactivation(facts, context.now),
    getReactivationEffectKey,
  );
}

async function readShownEffect(
  scope: AdminScope,
  context: AdminActionContext,
  professionalId: string,
  preview: (record: AdminProfessionalRecord) => SubscriptionStatus | null,
  toEffectKey: typeof getReactivationEffectKey = getShownEffectKey,
): Promise<string> {
  const record = await scope.findProfessional(professionalId, context);
  const after = record && preview(record);
  return record && after ? toEffectKey(record.status, after, context.now) : "rien à montrer";
}

/**
 * `forAdmin` pour les tests qui ne portent pas sur l'aperçu : chaque écriture montre d'abord son effet, juste avant
 * l'envoi, comme un écran à jour.
 */
export function forAdminUpToDate(db: DbClient) {
  const scope = forAdmin(db);
  return {
    ...scope,
    recordPayment: async (context: AdminActionContext, id: string, payment: Unshown<NewPayment>) =>
      scope.recordPayment(context, id, {
        ...payment,
        shownEffect: await readShownPaymentEffect(db, context, id, payment),
      }),
    grantExtension: async (context: AdminActionContext, id: string, extension: Unshown<NewExtension>) =>
      scope.grantExtension(context, id, {
        ...extension,
        shownEffect: await readShownEffect(scope, context, id, ({ facts }) =>
          previewExtension(facts, extension.days, context.now),
        ),
      }),
    activateVideo: async (context: AdminActionContext, id: string, activation: Unshown<NewVideoActivation>) =>
      scope.activateVideo(context, id, {
        ...activation,
        shownEffect: await readShownEffect(scope, context, id, ({ facts }) =>
          previewVideoActivation(facts, context.now),
        ),
      }),
    voidLastEntry: async (context: AdminActionContext, id: string, entry: Unshown<EntryToVoid>) =>
      scope.voidLastEntry(context, id, {
        ...entry,
        shownEffect: await readShownVoidEffect(db, context, id),
      }),
    suspend: async (context: AdminActionContext, id: string, suspension: Unshown<NewSuspension>) =>
      scope.suspend(context, id, {
        ...suspension,
        shownEffect: await readShownSuspensionEffect(db, context, id),
      }),
    reactivate: async (context: AdminActionContext, id: string) =>
      scope.reactivate(context, id, { shownEffect: await readShownReactivationEffect(db, context, id) }),
  };
}

/** Supprime une base créée par `createMigratedTestDatabase` (refuse toute autre base). */
export async function dropTestDatabase(
  databaseUrl: string,
  serverUrl: string = testDatabaseUrl,
): Promise<void> {
  const databaseName = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));
  if (!DISPOSABLE_DATABASE_NAME.test(databaseName)) {
    throw new Error(
      `Refus de supprimer la base « ${databaseName} » : ce n'est pas une base jetable de test.`,
    );
  }
  const admin = createDbClient(serverUrl);
  try {
    await admin.$executeRawUnsafe(`DROP DATABASE IF EXISTS "${databaseName}" WITH (FORCE)`);
  } finally {
    await admin.$disconnect();
  }
}

/**
 * Panne simulée (ticket 036) : la base refuse d'effacer ce `User` (déclencheur qui lève une erreur), pour vérifier
 * qu'un compte en échec n'arrête pas l'effacement des autres. **Base jetable seulement** ; toujours suivie de
 * `allowUserDeletion` (dans un `finally`).
 */
export async function refuseUserDeletion(db: DbClient, userId: string): Promise<void> {
  await db.$executeRawUnsafe(
    "CREATE OR REPLACE FUNCTION test_refuse_user_deletion() RETURNS trigger LANGUAGE plpgsql AS " +
      "'BEGIN RAISE EXCEPTION ''effacement refusé (test)''; END'",
  );
  await db.$executeRawUnsafe(
    'CREATE TRIGGER test_refuse_user_deletion BEFORE DELETE ON "User" FOR EACH ROW ' +
      `WHEN (OLD."id" = '${userId.replace(/'/g, "''")}') EXECUTE FUNCTION test_refuse_user_deletion()`,
  );
}

/** Retire la panne posée par `refuseUserDeletion`. */
export async function allowUserDeletion(db: DbClient): Promise<void> {
  await db.$executeRawUnsafe('DROP TRIGGER IF EXISTS test_refuse_user_deletion ON "User"');
  await db.$executeRawUnsafe("DROP FUNCTION IF EXISTS test_refuse_user_deletion()");
}
