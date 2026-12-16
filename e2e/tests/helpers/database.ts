import { execSync } from "node:child_process";
import { randomInt } from "node:crypto";
import path from "node:path";

const repositoryRoot = path.resolve(import.meta.dirname, "../../..");

/**
 * Lance une requête SQL sur la base des tests de bout en bout (adresse posée par playwright.config.ts), pour
 * préparer un cas qu'aucun écran ne permet encore de créer. Jamais de donnée venue de l'extérieur dans `sql`.
 */
export function runSql(sql: string): void {
  execSync("pnpm --filter @rdv/db exec prisma db execute --stdin", {
    cwd: repositoryRoot,
    input: sql,
    env: { ...process.env, DATABASE_URL: process.env.E2E_RESOLVED_DATABASE_URL },
    stdio: ["pipe", "ignore", "pipe"],
  });
}

/** Thèmes enregistrés d'un professionnel (énumération `Theme` de la base). */
export type ProfessionalTheme = "CLAY" | "NIGHT_SAFFRON" | "INK";

/**
 * Mobile marocain fictif (préfixe 061), différent à chaque appel (les tests lancés en parallèle partagent la base).
 */
export function uniqueMobile(): string {
  return `+21261${String(randomInt(1_000_000, 9_999_999))}`;
}

/**
 * Profil complet (nom et numéro déclaré, ticket 009) pour le compte de cette adresse, dans ce thème (ticket 032-b) :
 * plus rapide que de remplir P2, et le menu « Thème » n'existe pas encore. `declaredPhone` : `null` pour un
 * compte créé avant le ticket 009 (sans numéro, renvoyé sur P2). Valeurs fabriquées par les tests seulement.
 */
export function createProfessionalProfile(
  email: string,
  theme: ProfessionalTheme,
  slug: string,
  declaredPhone: string | null = uniqueMobile(),
): void {
  const phone = declaredPhone === null ? "NULL" : `'${declaredPhone}'`;
  runSql(
    `INSERT INTO "Professional" ("id", "userId", "displayName", "profession", "slug", "theme", "declaredPhoneE164") ` +
      `SELECT gen_random_uuid(), "id", 'Professionnel e2e', 'Coach', '${slug}', '${theme}', ${phone} ` +
      `FROM "User" WHERE "email" = '${email}';`,
  );
}

/** Change le thème enregistré du professionnel de cette adresse (en attendant le menu « Thème », 032-z). */
export function setProfessionalTheme(email: string, theme: ProfessionalTheme): void {
  runSql(
    `UPDATE "Professional" SET "theme" = '${theme}' ` +
      `WHERE "userId" = (SELECT "id" FROM "User" WHERE "email" = '${email}');`,
  );
}

/** Professionnel dont la suppression du compte est en cours (ticket 036) : son lien ne doit plus rien montrer. */
export function createProfessionalBeingDeleted(slug: string, displayName: string): void {
  runSql(
    `WITH u AS (INSERT INTO "User" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt") ` +
      `VALUES (gen_random_uuid(), '${displayName}', '${slug}@example.com', true, now(), now()) RETURNING "id") ` +
      `INSERT INTO "Professional" ("id", "userId", "displayName", "profession", "slug", "theme", "deletionRequestedAt") ` +
      `SELECT gen_random_uuid(), "id", '${displayName}', 'Coach', '${slug}', 'INK', now() FROM u;`,
  );
}

/**
 * Une plage horaire (lundi 9 h – 12 h, visio) pour le professionnel de cette adresse : plus rapide que de passer
 * par P3 (ticket 011, écran P4 avec ou sans créneaux).
 */
export function addWeeklyAvailability(email: string): void {
  runSql(
    `INSERT INTO "WeeklyAvailability" ("id", "professionalId", "weekday", "startLocal", "endLocal", "mode") ` +
      `SELECT gen_random_uuid(), p."id", 1, '09:00', '12:00', 'VIDEO' FROM "Professional" p ` +
      `JOIN "User" u ON u."id" = p."userId" WHERE u."email" = '${email}';`,
  );
}

/** Rendez-vous préparé pour un test de l'agenda (ticket 016-a). Instants en UTC (le Maroc est à GMT). */
export interface TestAppointment {
  /** Nom de la fiche du client (nom affiché tant que le ticket 015 n'a pas ajouté le nom tapé). */
  name: string;
  startsAt: Date;
  durationMin?: number;
  mode?: "VIDEO" | "IN_PERSON";
  status?: "BOOKED" | "CONFIRMED" | "CANCELLED";
  cancelledBy?: "CLIENT" | "PROFESSIONAL";
}

/** Texte SQL d'une chaîne (apostrophes doublées). Valeurs fabriquées par les tests seulement. */
function sqlText(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

/**
 * Rendez-vous du professionnel de cette adresse, chacun avec sa propre fiche client, en une seule requête (plus
 * rapide). Enregistrés « maintenant » selon l'horloge de la base : après l'ouverture d'un agenda déjà affiché, ils
 * sont donc « nouveaux » (S-036).
 */
export function addAppointments(email: string, appointments: readonly TestAppointment[]): void {
  const statements = appointments.map((appointment) => {
    const endsAt = new Date(appointment.startsAt.getTime() + (appointment.durationMin ?? 60) * 60_000);
    const status = appointment.status ?? "BOOKED";
    const isCancelled = status === "CANCELLED";
    return (
      `WITH p AS (SELECT p."id" FROM "Professional" p JOIN "User" u ON u."id" = p."userId" ` +
      `WHERE u."email" = ${sqlText(email)}), ` +
      `c AS (INSERT INTO "Client" ("id", "professionalId", "displayName", "phoneE164") ` +
      `SELECT gen_random_uuid(), p."id", ${sqlText(appointment.name)}, '${uniqueMobile()}' FROM p ` +
      `RETURNING "id", "professionalId") ` +
      `INSERT INTO "Appointment" ("id", "professionalId", "clientId", "startsAt", "endsAt", "mode", "status", ` +
      `"clientTimeZone", "cancelledBy", "cancelledAt") ` +
      `SELECT gen_random_uuid(), c."professionalId", c."id", '${appointment.startsAt.toISOString()}', ` +
      `'${endsAt.toISOString()}', '${appointment.mode ?? "VIDEO"}', '${status}', 'Africa/Casablanca', ` +
      `${isCancelled ? `'${appointment.cancelledBy ?? "CLIENT"}'` : "NULL"}, ${isCancelled ? "now()" : "NULL"} FROM c;`
    );
  });
  runSql(statements.join("\n"));
}
