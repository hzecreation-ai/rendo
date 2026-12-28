// Erreurs métier de la couche d'accès : le reste du code ne voit jamais un code d'erreur PostgreSQL.

/** Le créneau est déjà pris par un autre rendez-vous non annulé du même professionnel. */
export class SlotTakenError extends Error {
  constructor() {
    super("Ce créneau est déjà pris par un autre rendez-vous.");
    this.name = "SlotTakenError";
  }
}

/** Le professionnel ne prend plus de nouveau rendez-vous (ticket 059-e). La raison ne se dit jamais au client. */
export class BookingClosedError extends Error {
  constructor() {
    super("Les réservations de ce professionnel sont fermées.");
    this.name = "BookingClosedError";
  }
}

/** Le professionnel ne prend plus de nouveau rendez-vous en visio ; sur place, oui (ticket 059-e). */
export class VideoBookingClosedError extends Error {
  constructor() {
    super("Les réservations en visio de ce professionnel sont fermées.");
    this.name = "VideoBookingClosedError";
  }
}

/** L'enregistrement demandé n'existe pas chez ce professionnel (ou appartient à un autre). */
export class RecordNotFoundError extends Error {
  constructor(readonly entity: string) {
    super(`${entity} introuvable pour ce professionnel.`);
    this.name = "RecordNotFoundError";
  }
}

/**
 * Pourquoi une action de l'administration est refusée (ticket 059-f, CA4) :
 * - `NOT_FOUND` : compte inconnu ou effacé ; `DELETING` : compte en suppression ;
 * - `NOT_OPEN` : abonnement pas ouvert ; `SUSPENDED_MANUALLY` : réactiver d'abord ;
 * - `VIDEO_NOT_ACTIVATABLE` : pas actif, ou aucun jour sans visio jusqu'à l'échéance ;
 * - `ALREADY_VOIDED`, `NOT_LAST_ENTRY` : ligne déjà annulée, ou qui n'est pas la dernière valable ;
 * - `ALREADY_SUSPENDED`, `NOT_SUSPENDED` : suspension ou réactivation déjà faite ;
 * - `SITUATION_CHANGED` : l'effet n'est plus celui que l'écran montrait (ticket 059-m, CA9) ;
 * - `INVALID_INPUT` : saisie refusée, voir `field` ; `TEXT_TOO_LONG` : note ou motif trop long.
 */
export type AdminActionRefusal =
  | "NOT_FOUND"
  | "DELETING"
  | "NOT_OPEN"
  | "SUSPENDED_MANUALLY"
  | "VIDEO_NOT_ACTIVATABLE"
  | "ALREADY_VOIDED"
  | "NOT_LAST_ENTRY"
  | "ALREADY_SUSPENDED"
  | "NOT_SUSPENDED"
  | "SITUATION_CHANGED"
  | "INVALID_INPUT"
  | "TEXT_TOO_LONG";

/** Champ d'une saisie refusée. `submissionKey` : clé illisible, ou déjà utilisée pour une autre saisie. */
export type AdminActionField =
  | "submissionKey"
  | "plan"
  | "months"
  | "amountCentimes"
  | "method"
  | "receivedOn"
  | "note"
  | "days"
  | "reason";

/** Action de l'administration refusée : rien n'est écrit, ni ligne ni journal (ticket 059-f). */
export class AdminActionRefusedError extends Error {
  constructor(
    readonly refusal: AdminActionRefusal,
    readonly field: AdminActionField | null = null,
  ) {
    super(`Action de l'administration refusée : ${refusal}${field ? ` (${field})` : ""}.`);
    this.name = "AdminActionRefusedError";
  }
}

/** Code PostgreSQL d'une violation de contrainte d'exclusion. */
const EXCLUSION_VIOLATION = "23P01";

/** Profondeur maximale explorée : l'erreur PostgreSQL est rangée à 3 niveaux sous l'erreur Prisma. */
const MAX_DEPTH = 6;

/**
 * Cherche le code PostgreSQL d'origine dans une erreur Prisma. Avec l'adaptateur `pg`, il est rangé
 * dans `meta.driverAdapterError.cause.originalCode` (constaté avec Prisma 7.10.1) ; on le cherche
 * sans dépendre du chemin exact, pour résister à un changement de version.
 */
function findPostgresCodes(value: unknown, depth = 0, found: Set<string> = new Set()): Set<string> {
  if (depth > MAX_DEPTH || value === null || typeof value !== "object") {
    return found;
  }
  for (const [key, child] of Object.entries(value)) {
    if ((key === "originalCode" || key === "code") && typeof child === "string") {
      found.add(child);
    } else if (typeof child === "object") {
      findPostgresCodes(child, depth + 1, found);
    }
  }
  return found;
}

/** Vrai si l'erreur vient de la contrainte anti-chevauchement des rendez-vous. */
export function isSlotOverlapError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const holder = error as Error & { meta?: unknown; cause?: unknown };
  const codes = findPostgresCodes({ meta: holder.meta, cause: holder.cause });
  return codes.has(EXCLUSION_VIOLATION);
}

/** Code Prisma d'une violation de contrainte d'unicité. */
const PRISMA_UNIQUE_VIOLATION = "P2002";

/** Code PostgreSQL d'une violation de contrainte d'unicité. */
const POSTGRES_UNIQUE_VIOLATION = "23505";

/**
 * Vrai si l'erreur est une violation d'unicité (code Prisma `P2002`, ou code PostgreSQL `23505` rangé
 * sous l'erreur Prisma). Sert à `findOrCreateClient` quand deux appels créent la même fiche en même
 * temps (BUG-001).
 */
export function isUniqueViolationError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const holder = error as Error & { code?: unknown; meta?: unknown; cause?: unknown };
  if (holder.code === PRISMA_UNIQUE_VIOLATION) {
    return true;
  }
  const codes = findPostgresCodes({ meta: holder.meta, cause: holder.cause });
  return codes.has(POSTGRES_UNIQUE_VIOLATION);
}

/** Traduit l'erreur anti-chevauchement en `SlotTakenError` ; laisse passer toute autre erreur. */
export function translateSlotOverlap(error: unknown): unknown {
  return isSlotOverlapError(error) ? new SlotTakenError() : error;
}

/**
 * Le numéro appartient déjà à un autre compte (numéro prouvé d'un autre utilisateur, ou numéro déclaré d'un autre
 * professionnel ; ticket 009, CA6 ter). Le message ne dit jamais à qui.
 */
export class PhoneTakenError extends Error {
  constructor() {
    super("Ce numéro est déjà utilisé par un autre compte.");
    this.name = "PhoneTakenError";
  }
}

/**
 * La clé de réservation (`Appointment.bookingKey`) est déjà portée par un autre rendez-vous (ticket 015) : le même
 * formulaire a été envoyé deux fois. L'appelant relit le rendez-vous par cette clé, hors de la transaction.
 */
export class BookingKeyTakenError extends Error {
  constructor() {
    super("Cette clé de réservation a déjà servi.");
    this.name = "BookingKeyTakenError";
  }
}

/**
 * Suppression d'un client refusée (ticket 048) : il a plus de rendez-vous à venir que l'encadré de confirmation n'en
 * annonçait (une réservation est arrivée entre l'affichage et « Oui »). Rien n'est supprimé.
 */
export class UpcomingAppointmentsChangedError extends Error {
  constructor() {
    super("Le nombre de rendez-vous à venir a changé depuis l'affichage.");
    this.name = "UpcomingAppointmentsChangedError";
  }
}

/** Code Prisma d'un conflit d'écriture ou d'un interblocage qui a annulé la transaction (BUG-004). */
const PRISMA_TRANSACTION_CONFLICT = "P2034";

/** Codes PostgreSQL d'une transaction annulée qu'on peut rejouer : interblocage, échec de sérialisation. */
const POSTGRES_RETRYABLE_CODES = ["40P01", "40001"];

/**
 * Vrai si la transaction a été annulée par la base parce qu'elle croisait une autre transaction (interblocage
 * `40P01`, échec de sérialisation `40001`, code Prisma `P2034`) : rien n'a été écrit et la rejouer est sans
 * risque (BUG-004).
 */
export function isTransactionConflictError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const holder = error as Error & { code?: unknown; meta?: unknown; cause?: unknown };
  if (holder.code === PRISMA_TRANSACTION_CONFLICT) {
    return true;
  }
  const codes = findPostgresCodes({ meta: holder.meta, cause: holder.cause });
  return POSTGRES_RETRYABLE_CODES.some((code) => codes.has(code));
}
