/**
 * Compteurs d'usage par professionnel et par mois (architecture 5.2 et 6.1 ; ticket 004, CA7).
 *
 * Les rappels et la visio sont inclus dans l'abonnement, avec un plafond mensuel qui sera fixé après
 * le pilote (décision 13.4). Tant qu'aucun plafond n'est fixé, `isOverMonthlyCap()` répond toujours « non ».
 *
 * Le mois est compté en UTC (format `AAAA-MM`) ; c'est aussi l'heure légale du Maroc depuis le 2026-09-20.
 */

export type UsageKind = "WA_UTILITY" | "WA_AUTH" | "VIDEO_PARTICIPANT_MINUTES";

export const USAGE_KINDS: readonly UsageKind[] = ["WA_UTILITY", "WA_AUTH", "VIDEO_PARTICIPANT_MINUTES"];

export interface UsageEventInput {
  /** `null` pour un usage sans professionnel (par exemple le code de connexion d'un client). */
  professionalId: string | null;
  kind: UsageKind;
  quantity: number;
  occurredAt: Date;
}

export interface MonthlyUsage {
  professionalId: string | null;
  /** Mois UTC, au format `AAAA-MM`. */
  month: string;
  totals: Record<UsageKind, number>;
}

/** Plafond mensuel par type d'usage ; aucun n'est fixé tant que le porteur ne l'a pas décidé. */
export type MonthlyUsageCap = Partial<Record<UsageKind, number>>;

/** Plafond en vigueur : aucun (à fixer après le pilote). */
export const MONTHLY_USAGE_CAP: MonthlyUsageCap | null = null;

/** Mois UTC d'un instant, au format `AAAA-MM`. */
export function getUsageMonth(instant: Date): string {
  const month = String(instant.getUTCMonth() + 1).padStart(2, "0");
  return `${instant.getUTCFullYear()}-${month}`;
}

/** Additionne les événements d'usage par professionnel et par mois ; résultat trié par professionnel puis mois. */
export function aggregateMonthlyUsage(events: readonly UsageEventInput[]): MonthlyUsage[] {
  const byKey = new Map<string, MonthlyUsage>();
  for (const event of events) {
    const month = getUsageMonth(event.occurredAt);
    const key = `${event.professionalId ?? ""}|${month}`;
    let entry = byKey.get(key);
    if (!entry) {
      entry = { professionalId: event.professionalId, month, totals: emptyTotals() };
      byKey.set(key, entry);
    }
    entry.totals[event.kind] += event.quantity;
  }
  return [...byKey.values()].sort(
    (a, b) =>
      (a.professionalId ?? "").localeCompare(b.professionalId ?? "") || a.month.localeCompare(b.month),
  );
}

/**
 * Vrai si l'usage du mois dépasse le plafond. Sans plafond fixé (cas actuel), répond toujours « non ».
 */
export function isOverMonthlyCap(
  usage: MonthlyUsage,
  cap: MonthlyUsageCap | null = MONTHLY_USAGE_CAP,
): boolean {
  if (cap === null) return false;
  return USAGE_KINDS.some((kind) => {
    const limit = cap[kind];
    return limit !== undefined && usage.totals[kind] > limit;
  });
}

function emptyTotals(): Record<UsageKind, number> {
  return { WA_UTILITY: 0, WA_AUTH: 0, VIDEO_PARTICIPANT_MINUTES: 0 };
}
