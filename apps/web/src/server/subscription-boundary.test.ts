import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Ticket 059-e, CA10 (ADR 010, partie 3) : les rappels, les réponses, les liens personnels, la visio et « Mes
// rendez-vous » n'importent rien de l'abonnement. `professional-scope.ts`, partagé avec la réservation, est couvert par
// `closed-bookings-unchanged.int.test.ts` (`@rdv/db`), qui rend l'abonnement illisible.
const REPOSITORY_ROOT = path.resolve(import.meta.dirname, "../../../..");

/** Dossiers et fichiers qui ne doivent pas connaître l'abonnement. */
const INDEPENDENT_SOURCES = [
  "apps/jobs/src/send-due-reminders.ts",
  "apps/web/src/server/client-account-appointment.ts",
  "apps/web/src/server/managed-appointment.ts",
  "apps/web/src/server/video",
  "apps/web/src/server/whatsapp",
  "packages/db/src/access-links.ts",
  "packages/db/src/booking-receipt.ts",
  "packages/db/src/client-account.ts",
  "packages/db/src/client-appointment.ts",
  "packages/db/src/reminder-dispatch.ts",
  "packages/db/src/video-room.ts",
  "packages/db/src/whatsapp-webhook.ts",
  "packages/domain/src/appointments",
  "packages/domain/src/reminders",
  "packages/domain/src/video",
];

/** Tout nom de l'abonnement ; les notifications du téléphone (`PushSubscription`) sont un autre sujet. */
const SUBSCRIPTION_NAMES = /(?<!push-?)subscription|isBookingOpen|isVideoBookingOpen|isVideoIncluded/i;

function sourceFiles(relativePath: string): string[] {
  const absolutePath = path.join(REPOSITORY_ROOT, relativePath);
  if (statSync(absolutePath).isFile()) return [absolutePath];
  return readdirSync(absolutePath, { recursive: true, encoding: "utf8" })
    .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
    .map((name) => path.join(absolutePath, name));
}

describe("frontière de l'abonnement (ticket 059-e, CA10)", () => {
  it.each(INDEPENDENT_SOURCES)("%s n'en cite rien", (relativePath) => {
    const files = sourceFiles(relativePath);
    expect(files.length).toBeGreaterThan(0);
    const citing = files.filter((file) => SUBSCRIPTION_NAMES.test(readFileSync(file, "utf8")));
    expect(citing.map((file) => path.relative(REPOSITORY_ROOT, file))).toEqual([]);
  });

  it("le motif reconnaît bien la réservation, qui lit l'abonnement", () => {
    const scope = readFileSync(path.join(REPOSITORY_ROOT, "packages/db/src/professional-scope.ts"), "utf8");
    expect(SUBSCRIPTION_NAMES.test(scope)).toBe(true);
  });
});
