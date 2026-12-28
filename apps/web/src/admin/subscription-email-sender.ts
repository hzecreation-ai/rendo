import {
  type AdminScope,
  type DbClient,
  type SubscriptionOpening,
  markSubscriptionNotice,
  reserveSubscriptionNotice,
} from "@rdv/db";
import { type CalendarDay, type PaidPlanLine, getPaidPlanLine } from "@rdv/domain";
import {
  type SubscriptionEmailDate,
  type SubscriptionPlanLine,
  buildSubscriptionPaidEmail,
  formatDirhams,
} from "@rdv/i18n";
import { type EmailSender, sendSubscriptionEmail } from "@rdv/integrations";
import { describeAuthError } from "../auth/auth-journal";

/**
 * E-mail « paiement reçu », envoyé par le site juste après l'enregistrement (ticket 059-m, CA7 et CA14 ; ADR 010,
 * partie 6). Réservé **hors** de la transaction du paiement, pour un seul essai : un échec n'annule rien et se voit
 * dans la fiche. Deux envois du même formulaire : un seul e-mail, réservé par l'identifiant de la ligne.
 */

export interface PaymentEmailDependencies {
  db: DbClient;
  admin: AdminScope;
  opening: SubscriptionOpening;
  /** Adresse de contact du produit, écrite dans l'e-mail ; `null` : réglage absent. */
  contact: string | null;
  /** Lève si le service d'e-mail est mal réglé. */
  getSender: () => EmailSender;
  clock?: () => Date;
}

const toEmailDate = (day: CalendarDay): SubscriptionEmailDate => {
  const date = new Date(day);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, dayOfMonth: date.getUTCDate() };
};

function toEmailPlanLine(line: PaidPlanLine): SubscriptionPlanLine {
  switch (line.kind) {
    case "VIDEO_LATER":
      return { kind: line.kind, videoStart: toEmailDate(line.videoStartsOn) };
    case "BASIC_LATER":
      return { kind: line.kind, videoEnd: toEmailDate(line.videoEndsOn) };
    default:
      return line;
  }
}

/** Service d'e-mail, ou un service qui échoue toujours : l'essai est alors noté, et l'échec visible dans la fiche. */
function senderOrFailing({ contact, getSender }: PaymentEmailDependencies): EmailSender {
  try {
    if (contact !== null) return getSender();
    console.error(
      "Administration : CONTACT_EMAIL absente ou illisible, e-mail « paiement reçu » non envoyé.",
    );
  } catch (error) {
    console.error("Administration : service d'e-mail mal réglé.", describeAuthError([error]));
  }
  return { send: () => Promise.reject(new Error("Service d'e-mail indisponible.")) };
}

/** Ne lève jamais : le paiement est déjà noté. */
export async function sendPaymentReceivedEmail(
  dependencies: PaymentEmailDependencies,
  professionalId: string,
  entryId: string,
): Promise<void> {
  const { db, admin, opening, contact, clock = () => new Date() } = dependencies;
  try {
    const now = clock();
    const record = await admin.findProfessional(professionalId, { opening, now });
    const entry = record?.entries.find(({ id }) => id === entryId);
    // Déjà annulé (autre onglet), ou compte en suppression : rien à annoncer.
    const planLine = record && getPaidPlanLine(record.facts, entryId, now);
    const dueOn = entry?.recordedEffect?.dueAfter;
    if (!record || !entry || !planLine || record.status.state === "DELETING") return;
    if (entry.amountCentimes === null || !entry.method || entry.receivedOn === null || !dueOn) return;

    const { subject, text } = buildSubscriptionPaidEmail(record.locale, {
      contact: contact ?? "",
      amount: formatDirhams(entry.amountCentimes, record.locale),
      method: entry.method,
      receivedOn: toEmailDate(entry.receivedOn),
      date: toEmailDate(dueOn),
      planLine: toEmailPlanLine(planLine),
      isManuallySuspended: record.facts.isManuallySuspended,
    });
    await sendSubscriptionEmail({
      sender: senderOrFailing(dependencies),
      message: { to: record.email, locale: record.locale, subject, text },
      isAddressProven: record.isEmailProven,
      tracking: {
        reserve: () =>
          reserveSubscriptionNotice(
            db,
            { professionalId, kind: "PAYMENT_RECEIVED", eventKey: entryId },
            clock(),
            { maxAttempts: 1 },
          ),
        mark: (claim, status) => markSubscriptionNotice(db, claim, status, clock()),
      },
    });
  } catch (error) {
    console.error("Administration : e-mail « paiement reçu » non préparé.", describeAuthError([error]));
  }
}
