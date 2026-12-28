import type { AdminProfessionalRow } from "@rdv/db";
import {
  SUBSCRIPTION_SETTING_NAMES,
  type SubscriptionPlan,
  type SubscriptionSettings,
  type SubscriptionState,
} from "@rdv/domain";
import { formatAdminDate, formatAdminPrice } from "./admin-format";
import { ADMIN_TEXTS } from "./admin-texts";

const DAY_MS = 86_400_000;

/**
 * Ce que l'écran A2 montre (ticket 059-k), prêt à afficher. Une ligne part au navigateur, qui fait la recherche : rien
 * d'autre que ces champs, tous du professionnel (CA9).
 */
export interface ProfessionalListItem {
  id: string;
  name: string;
  /** Pour la recherche seulement : non affichés. */
  email: string;
  phoneE164: string | null;
  state: SubscriptionState;
  statusText: string;
  /** Absent avant l'ouverture et pour un compte en suppression. */
  dueText: string | null;
  /** Pendant la grâce seulement : premier jour sans réservations. */
  suspensionText: string | null;
  /** Formule du jour (CA13) ; absente sans paiement valable et, comme sur la fiche, pour un compte en suppression. */
  planText: string | null;
}

export function toProfessionalListItem(row: AdminProfessionalRow): ProfessionalListItem {
  const { state, dueOn, graceEndsOn } = row.status;
  const { plan, record, status } = ADMIN_TEXTS;
  return {
    id: row.id,
    name: row.displayName,
    email: row.email,
    phoneE164: row.phone?.e164 ?? null,
    state,
    statusText: status[state],
    dueText:
      dueOn === null || state === "NOT_OPEN" || state === "DELETING"
        ? null
        : record.dueDate(formatAdminDate(dueOn)),
    suspensionText:
      state === "GRACE" && graceEndsOn !== null
        ? record.suspendsOn(formatAdminDate(graceEndsOn + DAY_MS))
        : null,
    planText: row.shownPlan === null || state === "DELETING" ? null : plan[row.shownPlan],
  };
}

/** Tête de la liste : ouverture de l'abonnement, comptes suspendus par la date, prix lus. Jamais les consignes. */
export interface OpeningView {
  isOpen: boolean;
  /** Une phrase par paragraphe. */
  lines: string[];
  /** Comptes suspendus **par la date** (CA11) ; `null` s'il n'y en a pas. */
  suspendedText: string | null;
  priceLines: string[];
}

/** `states` : états déjà calculés pour la liste ; `null` si elle n'a pas pu être lue. */
export function toOpeningView(
  settings: SubscriptionSettings,
  states: readonly SubscriptionState[] | null,
): OpeningView {
  const { opening } = ADMIN_TEXTS;
  const suspendedCount = states?.filter((state) => state === "SUSPENDED_UNPAID").length ?? 0;
  return {
    isOpen: settings.isOpen,
    lines: settings.isOpen
      ? [opening.openSince(formatAdminDate(settings.startsOn))]
      : [opening.notOpen, ...whatIsLeft(settings)],
    suspendedText: settings.isOpen && suspendedCount > 0 ? opening.suspendedByDate(suspendedCount) : null,
    priceLines: [
      opening.prices.basic(...pricesOf(settings, "WITHOUT_VIDEO")),
      opening.prices.video(...pricesOf(settings, "WITH_VIDEO")),
    ],
  };
}

function whatIsLeft({ problems, startsOn }: Extract<SubscriptionSettings, { isOpen: false }>): string[] {
  const { opening } = ADMIN_TEXTS;
  if (problems.length > 0) {
    const names = new Set(problems.map(({ setting }) => setting));
    const missing = SUBSCRIPTION_SETTING_NAMES.filter((name) => names.has(name));
    return [opening.missing(missing.map((name) => opening.field[name]).join(", "))];
  }
  return startsOn === null ? [] : [opening.scheduled(formatAdminDate(startsOn))];
}

function pricesOf(
  { pricesCentimes }: SubscriptionSettings,
  plan: SubscriptionPlan,
): [monthly: string, yearly: string] {
  const text = (centimes: number | null) =>
    centimes === null ? ADMIN_TEXTS.opening.prices.missing : formatAdminPrice(centimes);
  return [text(pricesCentimes[plan][1]), text(pricesCentimes[plan][12])];
}
