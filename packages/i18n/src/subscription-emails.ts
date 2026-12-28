import { type CalendarDateParts, formatFullDate } from "./calendar";
import type { AppLocale } from "./locales";
import { MESSAGES } from "./messages";
import { fill } from "./push-messages";
import { isolateNameInText } from "./text-isolation";

/**
 * E-mails d'abonnement au professionnel (ticket 059-d ; ADR 010, partie 6 ; textes validés le 2026-12-28, avis du PO
 * `2026-12-28-admin-abonnement-po.md`, partie 5, clés `email.subscription*`).
 *
 * - Texte simple, sans lien : aucun lien de paiement.
 * - Prix, consignes de paiement et adresse de contact sont **reçus**, déjà écrits dans la langue de l'e-mail ; rien
 *   n'est lu ici, et rien n'en est interprété (un `{date}` ou un `$&` dans une consigne reste tel quel).
 * - Dates entières avec l'année, jamais « demain » : un e-mail se lit parfois tard.
 * - Aucun client ni aucun rendez-vous précis : ils ne sont même pas des entrées ici (US-P4, CA6).
 */

/** Nom du produit dans les e-mails, le même que dans ceux des codes de connexion (décision 28). */
const PRODUCT_NAME = "Rendo";

export interface SubscriptionEmailText {
  subject: string;
  /** Corps en texte simple, lignes séparées par `\n`. */
  text: string;
}

/** Jour civil au Maroc ; `month` : 1 = janvier … 12. */
export type SubscriptionEmailDate = Omit<CalendarDateParts, "weekday">;

/** Ce qui prend fin : l'essai gratuit, ou un abonnement déjà payé. */
export type SubscriptionPeriodKind = "TRIAL" | "ACTIVE";

/** Prix des réglages, montant et devise compris (« … DH » / « … درهم »). */
export interface SubscriptionPrices {
  monthlyPrice: string;
  yearlyPrice: string;
}

interface ContactVariable {
  /** Adresse de contact du produit, celle de la page « Confidentialité ». */
  contact: string;
}

interface PaymentVariables extends SubscriptionPrices, ContactVariable {
  /** Consignes de paiement dans la langue de l'e-mail ; elles peuvent tenir sur plusieurs lignes. */
  instructions: string;
}

function build(
  locale: AppLocale,
  template: { subject: string; body: string },
  values: Readonly<Record<string, string>>,
): SubscriptionEmailText {
  const all = { ...values, product: productName(locale) };
  return { subject: fill(template.subject, all), text: fill(template.body, all) };
}

/**
 * En arabe, le nom en lettres latines est isolé (BUG-048), dans l'objet aussi : celui de « abonnement ouvert »
 * commence par lui, et sans isolement il se lirait tout entier de gauche à droite.
 */
function productName(locale: AppLocale): string {
  return isolateNameInText(locale, PRODUCT_NAME);
}

/** Ouverture de l'abonnement, aux comptes qui existaient avant. `date` : dernier jour de l'essai. */
export function buildSubscriptionOpenedEmail(
  locale: AppLocale,
  variables: SubscriptionPrices & ContactVariable & { date: SubscriptionEmailDate },
): SubscriptionEmailText {
  const { date, monthlyPrice, yearlyPrice, contact } = variables;
  return build(locale, MESSAGES[locale].email.subscriptionOpened, {
    date: formatFullDate(date, locale),
    monthlyPrice,
    yearlyPrice,
    contact,
  });
}

/** Relance avant l'échéance : le même texte 7 jours et 1 jour avant. `date` : l'échéance. */
export function buildSubscriptionReminderEmail(
  locale: AppLocale,
  variables: PaymentVariables & { period: SubscriptionPeriodKind; date: SubscriptionEmailDate },
): SubscriptionEmailText {
  const { period, monthlyPrice, yearlyPrice, instructions, contact } = variables;
  const template = MESSAGES[locale].email.subscriptionReminder;
  const isTrial = period === "TRIAL";
  const date = formatFullDate(variables.date, locale);
  return build(
    locale,
    { subject: isTrial ? template.subjectTrial : template.subjectActive, body: template.body },
    {
      intro: fill(isTrial ? template.introTrial : template.introActive, {
        date,
        product: productName(locale),
      }),
      date,
      monthlyPrice,
      yearlyPrice,
      instructions,
      contact,
    },
  );
}

/** Début de la grâce. `date` : l'échéance passée ; `graceEnd` : dernier jour où un client peut réserver. */
export function buildSubscriptionGraceEmail(
  locale: AppLocale,
  variables: PaymentVariables & {
    period: SubscriptionPeriodKind;
    date: SubscriptionEmailDate;
    graceEnd: SubscriptionEmailDate;
  },
): SubscriptionEmailText {
  const { period, date, graceEnd, monthlyPrice, yearlyPrice, instructions, contact } = variables;
  const template = MESSAGES[locale].email.subscriptionGrace;
  return build(locale, template, {
    intro: fill(period === "TRIAL" ? template.introTrial : template.introActive, {
      date: formatFullDate(date, locale),
      product: productName(locale),
    }),
    graceEnd: formatFullDate(graceEnd, locale),
    monthlyPrice,
    yearlyPrice,
    instructions,
    contact,
  });
}

/** Suspension pour impayé. */
export function buildSubscriptionSuspendedEmail(
  locale: AppLocale,
  { monthlyPrice, yearlyPrice, instructions, contact }: PaymentVariables,
): SubscriptionEmailText {
  return build(locale, MESSAGES[locale].email.subscriptionSuspended, {
    monthlyPrice,
    yearlyPrice,
    instructions,
    contact,
  });
}

/** Suspension à la main : sans le motif, qui n'est vu que dans l'administration. */
export function buildSubscriptionSuspendedManuallyEmail(
  locale: AppLocale,
  { contact }: ContactVariable,
): SubscriptionEmailText {
  return build(locale, MESSAGES[locale].email.subscriptionSuspendedManually, { contact });
}

/** Ligne du modèle « paiement reçu » gardée seulement si le compte est suspendu à la main. */
const STILL_CLOSED_LINE = "{stillClosed}\n";

/** Paiement noté : confirmation, qui ne remplace pas une facture. `date` : la nouvelle échéance. */
export function buildSubscriptionPaidEmail(
  locale: AppLocale,
  variables: ContactVariable & {
    /** Montant reçu, devise comprise. */
    amount: string;
    method: "BANK_TRANSFER" | "CASH";
    receivedOn: SubscriptionEmailDate;
    date: SubscriptionEmailDate;
    /** Le paiement ne rouvre pas les réservations d'un compte suspendu à la main : l'e-mail le dit. */
    isManuallySuspended: boolean;
  },
): SubscriptionEmailText {
  const { amount, method, receivedOn, date, contact, isManuallySuspended } = variables;
  const template = MESSAGES[locale].email.subscriptionPaid;
  return build(
    locale,
    {
      subject: template.subject,
      body: isManuallySuspended ? template.body : template.body.replace(STILL_CLOSED_LINE, ""),
    },
    {
      amount,
      method: method === "CASH" ? template.methodCash : template.methodTransfer,
      receivedDate: formatFullDate(receivedOn, locale),
      date: formatFullDate(date, locale),
      stillClosed: fill(template.stillClosed, { contact }),
      contact,
    },
  );
}
