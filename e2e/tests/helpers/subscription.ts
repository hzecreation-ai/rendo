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

/** Suspension à la main, en cours. */
export function suspendProfessional(slug: string): void {
  runSql(
    `INSERT INTO "SubscriptionSuspension" ("id", "professionalId", "reason") ` +
      `VALUES (gen_random_uuid(), ${professionalOf(slug)}, 'Test');`,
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
