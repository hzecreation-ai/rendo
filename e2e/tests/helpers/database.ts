import { execFileSync } from "node:child_process";
import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

/** Exécuteur SQL par connexion directe (BUG-002) : voir `sql-runner.mjs`. */
const sqlRunner = path.join(import.meta.dirname, "sql-runner.mjs");

/**
 * Exécute `sql` sur la base des tests de bout en bout (adresse posée par playwright.config.ts) et rend les lignes
 * de la dernière requête. Un processus Node court avec une connexion PostgreSQL directe, au lieu de
 * `prisma db execute` qui démarrait tout l'outil Prisma à chaque appel (plusieurs secondes sous charge,
 * BUG-002). Une erreur SQL lève une exception, avec le message de PostgreSQL.
 */
function querySql(sql: string): Record<string, unknown>[] {
  const output = execFileSync(process.execPath, [sqlRunner], {
    input: sql,
    stdio: ["pipe", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024,
  });
  return (JSON.parse(output.toString("utf8")) as { rows: Record<string, unknown>[] }).rows;
}

/**
 * Lance une requête SQL sur la base des tests de bout en bout (adresse posée par playwright.config.ts), pour
 * préparer un cas qu'aucun écran ne permet encore de créer. Jamais de donnée venue de l'extérieur dans `sql`.
 * Plusieurs requêtes séparées par des points-virgules sont permises.
 */
export function runSql(sql: string): void {
  querySql(sql);
}

/** Thèmes enregistrés d'un professionnel (énumération `Theme` de la base). */
export type ProfessionalTheme = "CLAY" | "NIGHT_SAFFRON" | "INK";

/**
 * Valeur jamais rendue deux fois, même par un autre processus ou un lancement précédent (la base des tests garde ses
 * données). Le hasard seul finit par redonner une valeur (BUG-050, BUG-060) : chacune est réservée par un fichier vide
 * à son nom, à côté des faux messages WhatsApp ; si elle est déjà prise, on essaie la suivante.
 */
function reserveUnique(count: number, format: (index: number) => string): string {
  const outbox = process.env.E2E_WHATSAPP_OUTBOX_DIR;
  if (!outbox) throw new Error("E2E_WHATSAPP_OUTBOX_DIR n'est pas posée (voir playwright.config.ts).");
  const reserved = `${outbox}-numeros`;
  mkdirSync(reserved, { recursive: true });
  const start = randomInt(count);
  for (let step = 0; step < count; step += 1) {
    const value = format((start + step) % count);
    try {
      writeFileSync(path.join(reserved, value.replace("+", "")), "", { flag: "wx" });
      return value;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
  }
  throw new Error(`Plus de valeur unique : vider le dossier ${path.basename(reserved)}.`);
}

/** Mobile marocain fictif, différent à chaque appel. Préfixe 068 : aucun numéro fixe des tests ne le porte. */
export function uniqueMobile(): string {
  return reserveUnique(10_000_000, (index) => `+21268${String(index).padStart(7, "0")}`);
}

/** Le même, tel qu'on le lit à l'écran du client (« +212 6 80 12 34 56 »), et au format enregistré. */
export function uniqueSpacedMobile(): { typed: string; e164: string } {
  const e164 = uniqueMobile();
  return { typed: e164.replace(/^(\+212)(\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, "$1 $2 $3 $4 $5 $6"), e164 };
}

/** Numéro canadien fictif, différent à chaque appel (« +1 514 555 1234 »). */
export function uniqueCanadianPhone(): string {
  return reserveUnique(9_000, (index) => `+1514555${1_000 + index}`).replace(
    /^(\+1)(514)(555)(\d{4})$/,
    "$1 $2 $3 $4",
  );
}

/** Adresse IP fictive, différente à chaque appel (en-tête `X-Forwarded-For`). */
export function uniqueClientIp(): string {
  return reserveUnique(256 ** 3, (index) => `10.${index >> 16}.${(index >> 8) & 255}.${index & 255}`);
}

/**
 * Profil complet (nom et numéro déclaré, ticket 009) pour le compte de cette adresse, dans ce thème (ticket 032-b) :
 * plus rapide que de remplir P2, et le menu « Thème » n'existe pas encore. `declaredPhone` : `null` pour un
 * compte créé avant le ticket 009 (sans numéro, renvoyé sur P2). `locale` : langue du compte
 * (`Professional.locale`, ticket 045), indépendante du cookie de l'interface. Valeurs fabriquées par les tests seulement.
 */
export function createProfessionalProfile(
  email: string,
  theme: ProfessionalTheme,
  slug: string,
  declaredPhone: string | null = uniqueMobile(),
  locale: "fr" | "ar" = "fr",
): void {
  const phone = declaredPhone === null ? "NULL" : `'${declaredPhone}'`;
  runSql(
    `INSERT INTO "Professional" ("id", "userId", "displayName", "profession", "slug", "theme", "declaredPhoneE164", "locale") ` +
      `SELECT gen_random_uuid(), "id", 'Professionnel e2e', 'Coach', '${slug}', '${theme}', ${phone}, '${locale}' ` +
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
  /** Nom tapé pour ce rendez-vous (`Appointment.bookedName`) : celui que l'agenda affiche (CA3). */
  name: string;
  /** Nom de la fiche du client ; par défaut le même que `name`. */
  clientName?: string;
  startsAt: Date;
  durationMin?: number;
  mode?: "VIDEO" | "IN_PERSON";
  status?: "BOOKED" | "CONFIRMED" | "CANCELLED";
  cancelledBy?: "CLIENT" | "PROFESSIONAL";
  /** Numéro de la fiche (E.164) ; par défaut un mobile fictif unique. */
  phone?: string;
  /** Messages WhatsApp du rendez-vous (ticket 018 : langue du rendez-vous, message en échec). Aucun par défaut. */
  reminders?: TestReminder[];
  /** Instant de la confirmation par le client (ticket 021-f : « A confirmé le… ») ; aucun par défaut. */
  confirmedAt?: Date;
}

/** Message WhatsApp préparé pour un test (`Reminder`). */
export interface TestReminder {
  kind: "DAY_BEFORE" | "HOUR_BEFORE" | "CANCELLED_BY_PROFESSIONAL";
  status?: "PLANNED" | "SENT" | "DELIVERED" | "READ" | "FAILED" | "SKIPPED";
  locale?: "fr" | "ar";
  /** Instant de l'envoi (ticket 021-f : « Envoyé le… ») ; aucun par défaut. */
  sentAt?: Date;
  /** Cause d'un échec (ticket 021-f : `NOT_ON_WHATSAPP` → « Ce numéro n'a pas WhatsApp. ») ; aucune par défaut. */
  errorCode?: string;
}

/** Texte SQL d'une chaîne (apostrophes doublées). Valeurs fabriquées par les tests seulement. */
function sqlText(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

/** Heure d'envoi d'un message : 24 h ou 1 h avant le début ; le message d'annulation, maintenant. */
function dueAtSql(kind: TestReminder["kind"], startsAt: Date): string {
  if (kind === "CANCELLED_BY_PROFESSIONAL") return "now()";
  return `'${startsAt.toISOString()}'::timestamptz - interval '${kind === "DAY_BEFORE" ? "24 hours" : "1 hour"}'`;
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
    const reminders = appointment.reminders ?? [];
    const insertAppointment =
      `INSERT INTO "Appointment" ("id", "professionalId", "clientId", "startsAt", "endsAt", "mode", "status", ` +
      `"bookedName", "cancelledBy", "cancelledAt", "confirmedAt") ` +
      `SELECT gen_random_uuid(), c."professionalId", c."id", '${appointment.startsAt.toISOString()}', ` +
      `'${endsAt.toISOString()}', '${appointment.mode ?? "VIDEO"}', '${status}', ` +
      `${sqlText(appointment.name)}, ` +
      `${isCancelled ? `'${appointment.cancelledBy ?? "CLIENT"}'` : "NULL"}, ${isCancelled ? "now()" : "NULL"}, ` +
      `${appointment.confirmedAt ? `'${appointment.confirmedAt.toISOString()}'` : "NULL"} FROM c`;
    const reminderRows = reminders
      .map(
        (reminder) =>
          `(gen_random_uuid(), (SELECT "id" FROM a), '${reminder.kind}', 'rappel_sur_place', ` +
          `'${reminder.locale ?? "fr"}', ${dueAtSql(reminder.kind, appointment.startsAt)}, '${reminder.status ?? "PLANNED"}', ` +
          `${reminder.sentAt ? `'${reminder.sentAt.toISOString()}'` : "NULL"}, ` +
          `${reminder.errorCode ? sqlText(reminder.errorCode) : "NULL"})`,
      )
      .join(", ");
    const clientPart =
      `WITH p AS (SELECT p."id" FROM "Professional" p JOIN "User" u ON u."id" = p."userId" ` +
      `WHERE u."email" = ${sqlText(email)}), ` +
      `c AS (INSERT INTO "Client" ("id", "professionalId", "displayName", "phoneE164") ` +
      `SELECT gen_random_uuid(), p."id", ${sqlText(appointment.clientName ?? appointment.name)}, ` +
      `'${appointment.phone ?? uniqueMobile()}' FROM p RETURNING "id", "professionalId")`;
    if (reminders.length > 0) {
      return (
        `${clientPart}, a AS (${insertAppointment} RETURNING "id") ` +
        `INSERT INTO "Reminder" ("id", "appointmentId", "kind", "templateName", "locale", "dueAt", "status", ` +
        `"sentAt", "errorCode") ` +
        `VALUES ${reminderRows};`
      );
    }
    return `${clientPart} ${insertAppointment};`;
  });
  runSql(statements.join("\n"));
}

/** Plage hebdomadaire d'un professionnel de test (0 = dimanche … 6 = samedi, heures « HH:MM » du Maroc). */
export interface TestRange {
  weekday: number;
  start: string;
  end: string;
  mode: "VIDEO" | "IN_PERSON";
}

/**
 * Professionnel prêt à recevoir des réservations (écran C1, ticket 014) : compte, profil et plages, sans passer par
 * P1 à P3. Valeurs fabriquées par les tests seulement (lien, nom, métier, durée, fuseau, thème).
 */
export function createBookableProfessional(options: {
  slug: string;
  displayName?: string;
  profession?: string;
  theme?: ProfessionalTheme;
  durationMin?: number;
  timeZone?: string;
  ranges: TestRange[];
}): void {
  const {
    slug,
    displayName = "Nadia Tazi",
    profession = "Professeure de mathématiques",
    theme = "CLAY",
    durationMin = 60,
    timeZone = "Africa/Casablanca",
    ranges,
  } = options;
  const quote = (value: string) => `'${value.replace(/'/g, "''")}'`;
  const rangeRows = ranges
    .map(
      (range) =>
        `(gen_random_uuid(), (SELECT "id" FROM p), ${range.weekday}, '${range.start}', '${range.end}', '${range.mode}')`,
    )
    .join(", ");
  runSql(
    `WITH u AS (INSERT INTO "User" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt") ` +
      `VALUES (gen_random_uuid(), ${quote(displayName)}, '${slug}@example.com', true, now(), now()) RETURNING "id"), ` +
      `p AS (INSERT INTO "Professional" ("id", "userId", "displayName", "profession", "slug", "theme", ` +
      `"appointmentDurationMin", "timeZone") SELECT gen_random_uuid(), "id", ${quote(displayName)}, ` +
      `${quote(profession)}, '${slug}', '${theme}', ${durationMin}, '${timeZone}' FROM u RETURNING "id") ` +
      (ranges.length > 0
        ? `INSERT INTO "WeeklyAvailability" ("id", "professionalId", "weekday", "startLocal", "endLocal", "mode") VALUES ${rangeRows};`
        : `SELECT "id" FROM p;`),
  );
}

/** Rendez-vous pris chez le professionnel de ce lien, à cet instant (ticket 014 : heure qui n'est plus libre). */
export function bookAppointment(slug: string, startsAtIso: string, durationMin = 60): void {
  runSql(
    `WITH p AS (SELECT "id" FROM "Professional" WHERE "slug" = '${slug}'), ` +
      `c AS (INSERT INTO "Client" ("id", "professionalId", "displayName", "phoneE164", "createdAt") ` +
      `SELECT gen_random_uuid(), "id", 'Client e2e', '${uniqueMobile()}', now() FROM p RETURNING "id", "professionalId") ` +
      `INSERT INTO "Appointment" ("id", "professionalId", "clientId", "startsAt", "endsAt", "mode", "status", "bookedName", "createdAt") ` +
      `SELECT gen_random_uuid(), "professionalId", "id", '${startsAtIso}'::timestamptz, ` +
      `'${startsAtIso}'::timestamptz + interval '${durationMin} minutes', 'VIDEO', 'BOOKED', 'Client e2e', now() FROM c;`,
  );
}

/**
 * Lit une valeur dans la base des tests (ticket 015 : vérifier ce qu'une réservation a écrit), lue directement
 * (BUG-002 : plus besoin de la faire passer par une erreur PostgreSQL, `prisma db execute` n'affichant rien).
 * `sql` : une requête qui rend une seule valeur, fabriquée par les tests seulement.
 */
export function readJson<T>(sql: string): T {
  const rows = querySql(`SELECT coalesce(to_json((${sql}))::text, 'null') AS "value";`);
  const value = rows[0]?.value;
  if (typeof value !== "string") throw new Error("readJson : aucune valeur rendue.");
  return JSON.parse(value) as T;
}

/** Rendez-vous non annulés du professionnel de ce lien, avec leur fiche et leurs rappels (ticket 015). */
export interface BookedAppointment {
  startsAt: string;
  mode: string;
  bookedName: string;
  clientName: string;
  phoneE164: string;
  reminders: { kind: string; status: string; locale: string }[];
}

export function readAppointments(slug: string): BookedAppointment[] {
  return (
    readJson<BookedAppointment[] | null>(
      `SELECT json_agg(json_build_object('startsAt', a."startsAt", 'mode', a."mode", 'bookedName', a."bookedName", ` +
        `'clientName', c."displayName", 'phoneE164', c."phoneE164", ` +
        `'reminders', (SELECT json_agg(json_build_object('kind', r."kind", 'status', r."status", 'locale', r."locale") ` +
        `ORDER BY r."dueAt") FROM "Reminder" r WHERE r."appointmentId" = a."id")) ORDER BY a."startsAt") ` +
        `FROM "Appointment" a JOIN "Client" c ON c."id" = a."clientId" ` +
        `JOIN "Professional" p ON p."id" = a."professionalId" WHERE p."slug" = '${slug}' AND a."status" <> 'CANCELLED'`,
    ) ?? []
  );
}

/** Rendez-vous ouvert par son lien personnel (écran C4, ticket 021-e). Instants en UTC (le Maroc est à GMT). */
export interface TestManagedAppointment {
  /** Lien de réservation du professionnel, créé par `createBookableProfessional`. */
  slug: string;
  startsAt: Date;
  durationMin?: number;
  mode?: "VIDEO" | "IN_PERSON";
  status?: "BOOKED" | "CONFIRMED" | "CANCELLED";
  cancelledBy?: "CLIENT" | "PROFESSIONAL";
  /** Langue du rendez-vous (`locale` du rappel `DAY_BEFORE`, langue de la page C2 à la réservation). */
  locale?: "fr" | "ar";
  /** Usage du lien ; `MANAGE` par défaut (C4). */
  purpose?: "MANAGE" | "JOIN_VIDEO";
  /** Expiration du lien ; par défaut 30 minutes après la fin (ticket 021-b). */
  linkExpiresAt?: Date;
}

/**
 * Crée un rendez-vous chez le professionnel de ce lien, ses deux rappels (`DAY_BEFORE` envoyé, `HOUR_BEFORE` prévu)
 * et un lien personnel ; renvoie le jeton en clair (seul son hash SHA-256 est enregistré, comme au ticket 021-b).
 * Valeurs fabriquées par les tests seulement.
 */
export function createManagedAppointment(options: TestManagedAppointment): string {
  const token = randomBytes(16).toString("base64url");
  const tokenHash = createHash("sha256").update(token, "utf8").digest("base64url");
  const endsAt = new Date(options.startsAt.getTime() + (options.durationMin ?? 60) * 60_000);
  const expiresAt = options.linkExpiresAt ?? new Date(endsAt.getTime() + 30 * 60_000);
  const status = options.status ?? "BOOKED";
  const isCancelled = status === "CANCELLED";
  const locale = options.locale ?? "fr";
  runSql(
    `WITH p AS (SELECT "id" FROM "Professional" WHERE "slug" = ${sqlText(options.slug)}), ` +
      `c AS (INSERT INTO "Client" ("id", "professionalId", "displayName", "phoneE164") ` +
      `SELECT gen_random_uuid(), "id", 'Client e2e', '${uniqueMobile()}' FROM p RETURNING "id", "professionalId"), ` +
      `a AS (INSERT INTO "Appointment" ("id", "professionalId", "clientId", "startsAt", "endsAt", "mode", "status", ` +
      `"bookedName", "cancelledBy", "cancelledAt") ` +
      `SELECT gen_random_uuid(), "professionalId", "id", '${options.startsAt.toISOString()}', '${endsAt.toISOString()}', ` +
      `'${options.mode ?? "IN_PERSON"}', '${status}', 'Client e2e', ` +
      `${isCancelled ? `'${options.cancelledBy ?? "CLIENT"}'` : "NULL"}, ${isCancelled ? "now()" : "NULL"} FROM c ` +
      `RETURNING "id", "startsAt"), ` +
      `r AS (INSERT INTO "Reminder" ("id", "appointmentId", "kind", "templateName", "locale", "dueAt", "status") ` +
      `SELECT gen_random_uuid(), "id", 'DAY_BEFORE'::"ReminderKind", 'rappel_sur_place', '${locale}'::"Locale", "startsAt" - interval '1 day', 'SENT'::"ReminderStatus" FROM a ` +
      `UNION ALL SELECT gen_random_uuid(), "id", 'HOUR_BEFORE'::"ReminderKind", 'rappel_sur_place', '${locale}'::"Locale", "startsAt" - interval '1 hour', ` +
      `'${isCancelled ? "SKIPPED" : "PLANNED"}'::"ReminderStatus" FROM a) ` +
      `INSERT INTO "AccessLink" ("id", "appointmentId", "purpose", "tokenHash", "expiresAt") ` +
      `SELECT gen_random_uuid(), "id", '${options.purpose ?? "MANAGE"}', '${tokenHash}', '${expiresAt.toISOString()}' FROM a;`,
  );
  return token;
}

/** État enregistré du rendez-vous d'un lien personnel et de ses rappels (ticket 021-e). */
export function readManagedAppointment(token: string): {
  status: string;
  cancelledBy: string | null;
  confirmedAt: string | null;
  reminders: { kind: string; status: string }[];
} {
  const tokenHash = createHash("sha256").update(token, "utf8").digest("base64url");
  return readJson(
    `SELECT json_build_object('status', a."status", 'cancelledBy', a."cancelledBy", 'confirmedAt', a."confirmedAt", ` +
      `'reminders', (SELECT json_agg(json_build_object('kind', r."kind", 'status', r."status") ORDER BY r."kind") ` +
      `FROM "Reminder" r WHERE r."appointmentId" = a."id")) ` +
      `FROM "AccessLink" l JOIN "Appointment" a ON a."id" = l."appointmentId" WHERE l."tokenHash" = '${tokenHash}'`,
  );
}

/** Identifiant du rendez-vous de ce nom (nom tapé) chez le professionnel de cette adresse (ticket 018). */
export function appointmentIdOf(email: string, name: string): string {
  const id = readJson<string | null>(
    `SELECT a."id" FROM "Appointment" a JOIN "Professional" p ON p."id" = a."professionalId" ` +
      `JOIN "User" u ON u."id" = p."userId" WHERE u."email" = ${sqlText(email)} ` +
      `AND a."bookedName" = ${sqlText(name)} ORDER BY a."startsAt" LIMIT 1`,
  );
  if (!id) throw new Error(`Rendez-vous « ${name} » introuvable.`);
  return id;
}

/** Statut, auteur de l'annulation et messages d'un rendez-vous (ticket 018 : effet de l'annulation). */
export interface StoredAppointment {
  status: string;
  cancelledBy: string | null;
  reminders: { kind: string; status: string; locale: string }[];
}

export function readAppointment(appointmentId: string): StoredAppointment {
  return readJson<StoredAppointment>(
    `SELECT json_build_object('status', a."status", 'cancelledBy', a."cancelledBy", 'reminders', ` +
      `(SELECT coalesce(json_agg(json_build_object('kind', r."kind", 'status', r."status", 'locale', r."locale") ` +
      `ORDER BY r."kind"), '[]'::json) FROM "Reminder" r WHERE r."appointmentId" = a."id")) ` +
      `FROM "Appointment" a WHERE a."id" = '${appointmentId}'`,
  );
}

/**
 * Lien personnel de plus pour un rendez-vous déjà créé (ticket 022-c : lien `JOIN_VIDEO` du client pour le rendez-vous
 * que le professionnel ouvre lui aussi) ; renvoie le jeton en clair (seul son hash est enregistré, ticket 021-b).
 * Expiration : 30 minutes après la fin du rendez-vous, comme le vrai lien.
 */
export function createAccessLinkFor(appointmentId: string, purpose: "MANAGE" | "JOIN_VIDEO"): string {
  const token = randomBytes(16).toString("base64url");
  const tokenHash = createHash("sha256").update(token, "utf8").digest("base64url");
  runSql(
    `INSERT INTO "AccessLink" ("id", "appointmentId", "purpose", "tokenHash", "expiresAt") ` +
      `SELECT gen_random_uuid(), "id", '${purpose}', '${tokenHash}', "endsAt" + interval '30 minutes' ` +
      `FROM "Appointment" WHERE "id" = ${sqlText(appointmentId)};`,
  );
  return token;
}

/** Rendez-vous d'une fiche préparée par `addClientWithAppointments` (nom tapé : celui de la fiche par défaut). */
export type ClientAppointmentSpec = Omit<TestAppointment, "name" | "clientName" | "phone" | "reminders"> & {
  name?: string;
};

/**
 * Une fiche client et plusieurs rendez-vous sur cette même fiche (écrans P7 et P8, ticket 019), en une requête.
 * `name` de chaque rendez-vous : le nom tapé à la réservation (par défaut celui de la fiche).
 */
export function addClientWithAppointments(
  email: string,
  client: { name: string; phone?: string },
  appointments: readonly ClientAppointmentSpec[],
): void {
  const rows = appointments
    .map((appointment) => {
      const endsAt = new Date(appointment.startsAt.getTime() + (appointment.durationMin ?? 60) * 60_000);
      const status = appointment.status ?? "BOOKED";
      const isCancelled = status === "CANCELLED";
      return (
        `(gen_random_uuid(), '${appointment.startsAt.toISOString()}'::timestamptz, ` +
        `'${endsAt.toISOString()}'::timestamptz, '${appointment.mode ?? "VIDEO"}'::"AppointmentMode", ` +
        `'${status}'::"AppointmentStatus", ${sqlText(appointment.name ?? client.name)}, ` +
        `${isCancelled ? `'${appointment.cancelledBy ?? "CLIENT"}'::"CancelledBy"` : 'NULL::"CancelledBy"'}, ` +
        `${isCancelled ? "now()" : "NULL::timestamptz"})`
      );
    })
    .join(", ");
  const insertClient =
    `WITH p AS (SELECT p."id" FROM "Professional" p JOIN "User" u ON u."id" = p."userId" ` +
    `WHERE u."email" = ${sqlText(email)}), ` +
    `c AS (INSERT INTO "Client" ("id", "professionalId", "displayName", "phoneE164") ` +
    `SELECT gen_random_uuid(), p."id", ${sqlText(client.name)}, '${client.phone ?? uniqueMobile()}' FROM p ` +
    `RETURNING "id", "professionalId")`;
  if (rows === "") {
    runSql(`${insertClient} SELECT 1 FROM c;`);
    return;
  }
  runSql(
    `${insertClient} INSERT INTO "Appointment" ("id", "professionalId", "clientId", "startsAt", "endsAt", "mode", ` +
      `"status", "bookedName", "cancelledBy", "cancelledAt") ` +
      `SELECT v.id, c."professionalId", c."id", v.s, v.e, v.m, v.st, v.n, v.cb, v.ca ` +
      `FROM c, (VALUES ${rows}) AS v(id, s, e, m, st, n, cb, ca);`,
  );
}

/**
 * `count` clients « Client 0001 »… avec chacun un rendez-vous passé (un par heure, en remontant depuis `latest`),
 * en une requête : longue liste de P7 (ticket 019, 1 000 clients).
 */
export function addManyClients(email: string, count: number, latest: Date): void {
  runSql(
    `WITH p AS (SELECT p."id" FROM "Professional" p JOIN "User" u ON u."id" = p."userId" ` +
      `WHERE u."email" = ${sqlText(email)}), ` +
      `c AS (INSERT INTO "Client" ("id", "professionalId", "displayName", "phoneE164") ` +
      `SELECT gen_random_uuid(), p."id", 'Client ' || lpad(g::text, 4, '0'), '+2126' || lpad((70000000 + g)::text, 8, '0') ` +
      `FROM p, generate_series(1, ${count}) AS g RETURNING "id", "professionalId", "displayName") ` +
      `INSERT INTO "Appointment" ("id", "professionalId", "clientId", "startsAt", "endsAt", "mode", "status", ` +
      `"bookedName") ` +
      `SELECT gen_random_uuid(), c."professionalId", c."id", ` +
      `'${latest.toISOString()}'::timestamptz - (substring(c."displayName" from 8)::int * interval '1 hour'), ` +
      `'${latest.toISOString()}'::timestamptz - (substring(c."displayName" from 8)::int * interval '1 hour') + interval '1 hour', ` +
      `'VIDEO', 'CONFIRMED', c."displayName" FROM c;`,
  );
}

/** Rendez-vous d'un client identifié par son numéro, chez le professionnel d'un lien (ticket 027-b). */
export interface TestClientAppointment {
  slug: string;
  phoneE164: string;
  startsAt: Date;
  durationMin?: number;
  mode?: "VIDEO" | "IN_PERSON";
  status?: "BOOKED" | "CONFIRMED" | "CANCELLED";
  cancelledBy?: "CLIENT" | "PROFESSIONAL";
}

/**
 * Crée des rendez-vous pour ce numéro (la fiche `Client` du professionnel est créée au besoin, une par numéro), sans
 * lien personnel : le compte client les retrouve par son numéro prouvé (C7, ticket 027-b). Une seule requête pour
 * toute la liste (100 rendez-vous chez 5 professionnels). Renvoie les identifiants, dans l'ordre donné. Valeurs
 * fabriquées par les tests seulement.
 */
export function createClientAppointments(appointments: TestClientAppointment[]): string[] {
  const ids = appointments.map(() => randomUUID());
  const clients = [...new Map(appointments.map((a) => [`${a.slug}|${a.phoneE164}`, a])).values()]
    .map(
      (a) =>
        `INSERT INTO "Client" ("id", "professionalId", "displayName", "phoneE164") ` +
        `SELECT gen_random_uuid(), "id", 'Client e2e', ${sqlText(a.phoneE164)} FROM "Professional" ` +
        `WHERE "slug" = ${sqlText(a.slug)} ON CONFLICT ("professionalId", "phoneE164") DO NOTHING;`,
    )
    .join(" ");
  const rows = appointments.map((a, index) => {
    const endsAt = new Date(a.startsAt.getTime() + (a.durationMin ?? 60) * 60_000);
    const status = a.status ?? "BOOKED";
    const isCancelled = status === "CANCELLED";
    return (
      `INSERT INTO "Appointment" ("id", "professionalId", "clientId", "startsAt", "endsAt", "mode", "status", ` +
      `"bookedName", "cancelledBy", "cancelledAt") ` +
      `SELECT '${ids[index]}', p."id", c."id", '${a.startsAt.toISOString()}', '${endsAt.toISOString()}', ` +
      `'${a.mode ?? "VIDEO"}', '${status}', 'Client e2e', ` +
      `${isCancelled ? `'${a.cancelledBy ?? "CLIENT"}'` : "NULL"}, ${isCancelled ? "now()" : "NULL"} ` +
      `FROM "Professional" p JOIN "Client" c ON c."professionalId" = p."id" AND c."phoneE164" = ${sqlText(a.phoneE164)} ` +
      `WHERE p."slug" = ${sqlText(a.slug)};`
    );
  });
  runSql(`${clients} ${rows.join(" ")}`);
  return ids;
}

/** Statut enregistré d'un rendez-vous (ticket 027-b). */
export function readAppointmentStatus(appointmentId: string): string {
  return readJson<string>(`SELECT "status" FROM "Appointment" WHERE "id" = '${appointmentId}'`);
}
