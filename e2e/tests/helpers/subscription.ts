import { runSql } from "./database";

// États de l'abonnement d'un professionnel (ticket 059-i), écrits en base. À utiliser sur le cinquième serveur, seul où
// l'abonnement est ouvert (`playwright.config.ts`). Un compte ordinaire des tests, créé aujourd'hui, est en essai.

const professionalOf = (slug: string) => `(SELECT "id" FROM "Professional" WHERE "slug" = '${slug}')`;

/** Compte créé il y a 60 jours, sans paiement : l'essai et la grâce sont finis, réservations fermées par la date. */
export function letTrialExpire(slug: string): void {
  runSql(
    `UPDATE "Professional" SET "createdAt" = now() - interval '60 days' WHERE "id" = ${professionalOf(slug)};`,
  );
}

/**
 * Compte créé il y a `days` jours (ticket 059-j) : l'essai finit le 30e jour, la grâce le 37e. Rend l'échéance de
 * l'essai (`AAAA-MM-JJ`, heure du Maroc = UTC).
 */
export function setAccountAge(slug: string, days: number): string {
  runSql(
    `UPDATE "Professional" SET "createdAt" = now() - interval '${days} days' WHERE "id" = ${professionalOf(slug)};`,
  );
  return new Date(Date.now() + (30 - days) * 86_400_000).toISOString().slice(0, 10);
}

/** Paiement fictif reçu et noté il y a `daysAgo` jours (ticket 059-j). */
export function addPayment(
  slug: string,
  { plan, months, daysAgo }: { plan: "WITH_VIDEO" | "WITHOUT_VIDEO"; months: 1 | 12; daysAgo: number },
): void {
  const moment = `now() - interval '${daysAgo} days'`;
  runSql(
    `INSERT INTO "SubscriptionEntry" ("id", "professionalId", "kind", "submissionKey", "recordedAt", "plan", "months", ` +
      `"amountCentimes", "currency", "method", "receivedOn") ` +
      `VALUES (gen_random_uuid(), ${professionalOf(slug)}, 'PAYMENT', gen_random_uuid(), ${moment}, ` +
      `'${plan}', ${months}, 1000, 'MAD', 'CASH', (${moment})::date);`,
  );
}

/** Un e-mail avec les consignes de paiement est parti pour cette échéance (ticket 059-j). */
export function markInstructionsSent(slug: string, dueOn: string): void {
  runSql(
    `INSERT INTO "SubscriptionNotice" ("id", "professionalId", "kind", "eventKey", "status", "attempts") ` +
      `VALUES (gen_random_uuid(), ${professionalOf(slug)}, 'REMINDER_7', '${dueOn}', 'SENT', 1);`,
  );
}

/**
 * Abonnement de ce professionnel **illisible**, et de lui seul (ticket 059-j) : une ligne d'une sorte que l'application
 * ne connaît pas. Les autres tests, en même temps sur la même base, ne sont pas touchés. La sorte est ajoutée à la base
 * jetable des tests ; `makeSubscriptionReadable` retire la ligne.
 */
export function makeSubscriptionUnreadable(slug: string): void {
  // Deux requêtes : une valeur neuve ne sert pas dans la transaction qui l'ajoute.
  runSql(`ALTER TYPE "SubscriptionEntryKind" ADD VALUE IF NOT EXISTS 'UNKNOWN_FOR_TESTS';`);
  runSql(
    `INSERT INTO "SubscriptionEntry" ("id", "professionalId", "kind", "submissionKey") ` +
      `VALUES (gen_random_uuid(), ${professionalOf(slug)}, 'UNKNOWN_FOR_TESTS', gen_random_uuid());`,
  );
}

/** L'abonnement de ce professionnel se lit de nouveau. */
export function makeSubscriptionReadable(slug: string): void {
  runSql(
    `DELETE FROM "SubscriptionEntry" WHERE "kind" = 'UNKNOWN_FOR_TESTS' AND "professionalId" = ${professionalOf(slug)};`,
  );
}

/** Suspension à la main, en cours. `reason` : motif, que personne d'autre que l'administrateur ne doit lire. */
export function suspendProfessional(slug: string, reason = "Test"): void {
  runSql(
    `INSERT INTO "SubscriptionSuspension" ("id", "professionalId", "reason") ` +
      `VALUES (gen_random_uuid(), ${professionalOf(slug)}, '${reason}');`,
  );
}

/** Fin de la suspension à la main. */
export function reactivateProfessional(slug: string): void {
  runSql(
    `UPDATE "SubscriptionSuspension" SET "liftedAt" = now() ` +
      `WHERE "professionalId" = ${professionalOf(slug)} AND "liftedAt" IS NULL;`,
  );
}

/** Un an « sans visio », payé pendant l'essai, aujourd'hui fini : la visio est fermée, le reste est ouvert. */
export function payWithoutVideo(slug: string): void {
  letTrialExpire(slug);
  runSql(
    `INSERT INTO "SubscriptionEntry" ("id", "professionalId", "kind", "submissionKey", "recordedAt", "plan", "months", ` +
      `"amountCentimes", "currency", "method", "receivedOn") ` +
      `VALUES (gen_random_uuid(), ${professionalOf(slug)}, 'PAYMENT', gen_random_uuid(), now() - interval '40 days', ` +
      `'WITHOUT_VIDEO', 12, 1000, 'MAD', 'CASH', (now() - interval '40 days')::date);`,
  );
}

/** Tous les paiements de ce professionnel changent de formule (ticket 059-r) : la visio revient, ou se ferme. */
export function changePlan(slug: string, plan: "WITH_VIDEO" | "WITHOUT_VIDEO"): void {
  runSql(
    `UPDATE "SubscriptionEntry" SET "plan" = '${plan}' WHERE "kind" = 'PAYMENT' AND "professionalId" = ${professionalOf(slug)};`,
  );
}

/** Remplace la semaine type de ce professionnel (ticket 059-r). */
export function setWeek(
  slug: string,
  ranges: readonly { weekday: number; start: string; end: string; mode: "VIDEO" | "IN_PERSON" }[],
): void {
  runSql(
    `DELETE FROM "WeeklyAvailability" WHERE "professionalId" = ${professionalOf(slug)}; ` +
      ranges
        .map(
          ({ weekday, start, end, mode }) =>
            `INSERT INTO "WeeklyAvailability" ("id", "professionalId", "weekday", "startLocal", "endLocal", "mode") ` +
            `VALUES (gen_random_uuid(), ${professionalOf(slug)}, ${weekday}, '${start}', '${end}', '${mode}');`,
        )
        .join(" "),
  );
}
