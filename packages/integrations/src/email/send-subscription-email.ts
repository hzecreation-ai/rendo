/**
 * Envoi d'un e-mail d'abonnement, une seule fois et suivi (ticket 059-d, CA6 ; ADR 010, partie 6) : réserver, envoyer,
 * marquer. Les fonctions de suivi sont **reçues** : ce paquet n'importe pas `@rdv/db`, où elles se trouvent
 * (`reserveSubscriptionNotice` et `markSubscriptionNotice`).
 *
 * Rien n'est jamais levé : un e-mail raté n'annule ni un paiement ni une suspension, et n'arrête pas les rappels.
 */
import {
  type EmailMessage,
  type EmailSender,
  EmailSendError,
  type EmailSendErrorKind,
  isUndeliverableEmailAddress,
  maskEmailAddress,
} from "./email-sender";

/** Réponse de la réservation : cet appel tient l'envoi, ou il n'a rien à envoyer. */
export type SubscriptionNoticeClaim<Refusal extends string = string> =
  { isReserved: true; noticeId: string; attempt: number } | { isReserved: false; reason: Refusal };

export interface SubscriptionEmailTracking<Refusal extends string = string> {
  /** Réserve l'envoi **avant** tout appel au service d'e-mail. */
  reserve: () => Promise<SubscriptionNoticeClaim<Refusal>>;
  /** Note le résultat de l'essai réservé. */
  mark: (claim: { noticeId: string; attempt: number }, status: "SENT" | "FAILED") => Promise<void>;
}

export interface SubscriptionEmailInput<Refusal extends string = string> {
  sender: EmailSender;
  /** La clé d'idempotence n'est pas à fournir : c'est l'identifiant de la réservation. */
  message: Omit<EmailMessage, "idempotencyKey">;
  /** Adresse prouvée par son titulaire (`User.emailVerified`) ; sinon rien ne part. */
  isAddressProven: boolean;
  tracking: SubscriptionEmailTracking<Refusal>;
  /** Où écrire une ligne quand le suivi échoue ou que l'adresse est refusée (par défaut : journal d'erreurs). */
  log?: (line: string) => void;
}

/**
 * - cause d'un `EmailSendError` : le service d'e-mail a refusé ou n'a pas répondu ;
 * - `UNPROVEN_ADDRESS`, `UNDELIVERABLE_ADDRESS` : le service n'a pas été appelé ;
 * - `NOT_RESERVED` : la base n'a pas répondu à la réservation, rien n'est parti.
 */
export type SubscriptionEmailFailure =
  EmailSendErrorKind | "UNPROVEN_ADDRESS" | "UNDELIVERABLE_ADDRESS" | "NOT_RESERVED";

/** `isRecorded` faux : le résultat est sûr, mais il n'a pas pu être écrit ; la ligne reste « réservée ». */
export type SubscriptionEmailResult<Refusal extends string = string> =
  | { status: "SENT"; isRecorded: boolean }
  | { status: "SKIPPED"; reason: Refusal }
  | { status: "FAILED"; cause: SubscriptionEmailFailure; isRecorded: boolean };

export async function sendSubscriptionEmail<Refusal extends string>(
  input: SubscriptionEmailInput<Refusal>,
): Promise<SubscriptionEmailResult<Refusal>> {
  const { message, tracking } = input;
  // Jamais l'erreur elle-même, ni l'objet ni le corps (prix, consignes) : la cause et l'adresse masquée suffisent.
  const writeLine = input.log ?? ((line: string) => console.error(line));
  const log = (what: string) => writeLine(`[e-mail d'abonnement] ${maskEmailAddress(message.to)} : ${what}`);

  let claim: SubscriptionNoticeClaim<Refusal>;
  try {
    claim = await tracking.reserve();
  } catch {
    log("réservation impossible, rien n'est envoyé");
    return { status: "FAILED", cause: "NOT_RESERVED", isRecorded: false };
  }
  if (!claim.isReserved) return { status: "SKIPPED", reason: claim.reason };
  const { noticeId, attempt } = claim;

  const record = async (status: "SENT" | "FAILED"): Promise<boolean> => {
    try {
      await tracking.mark({ noticeId, attempt }, status);
      return true;
    } catch {
      log(`résultat ${status} non enregistré`);
      return false;
    }
  };

  const cause = await deliver(input, noticeId);
  if (cause === null) return { status: "SENT", isRecorded: await record("SENT") };
  if (cause === "UNPROVEN_ADDRESS" || cause === "UNDELIVERABLE_ADDRESS") log(`rien n'est envoyé, ${cause}`);
  return { status: "FAILED", cause, isRecorded: await record("FAILED") };
}

/** Appelle le service d'e-mail, sauf pour une adresse refusée d'avance ; rend la cause de l'échec, ou `null`. */
async function deliver(
  { sender, message, isAddressProven }: SubscriptionEmailInput,
  noticeId: string,
): Promise<SubscriptionEmailFailure | null> {
  if (isUndeliverableEmailAddress(message.to)) return "UNDELIVERABLE_ADDRESS";
  if (!isAddressProven) return "UNPROVEN_ADDRESS";
  try {
    await sender.send({ ...message, idempotencyKey: noticeId });
    return null;
  } catch (error) {
    return error instanceof EmailSendError ? error.kind : "UNAVAILABLE";
  }
}
