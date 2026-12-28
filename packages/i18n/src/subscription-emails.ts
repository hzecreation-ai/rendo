import { type CalendarDateParts, formatFullDate } from "./calendar";
import type { AppLocale } from "./locales";
import { MESSAGES } from "./messages";
import { fill } from "./push-messages";
import { isolateNameInText } from "./text-isolation";

/**
 * E-mails d'abonnement au professionnel (ticket 059-d ; ADR 010, partie 6 ; textes validés le 2026-12-28, avis du PO
 * `2026-12-28-admin-abonnement-po.md`, partie 5, modifié par `2026-12-28-deux-formules-po.md`, partie 2 : deux formules,
 * sans et avec visio, décision 59 ; clés `email.subscription*`).
 *
 * - Texte simple, aucun lien de paiement. Le seul lien est celui des conditions de l'abonnement, dans les e-mails qui
 *   parlent de payer (ticket 059-p) : c'est là que le professionnel décide.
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
  /** Formule « Sans visio ». */
  basicMonthlyPrice: string;
  basicYearlyPrice: string;
  /** Formule « Avec visio ». */
  videoMonthlyPrice: string;
  videoYearlyPrice: string;
}

/**
 * Phrase sur la formule dans « paiement reçu », calculée par l'appelant après l'enregistrement :
 * - `VIDEO` : payé avec visio, sauf cas suivant ;
 * - `VIDEO_LATER` : payé avec visio, à la suite d'une période sans visio pas encore finie ;
 * - `BASIC_LATER` : payé sans visio, visio encore ouverte aujourd'hui ;
 * - `BASIC_NOW` : payé sans visio, visio fermée aujourd'hui.
 */
export type SubscriptionPlanLine =
  | { kind: "VIDEO" }
  | { kind: "VIDEO_LATER"; /** Premier jour où la visio est ouverte. */ videoStart: SubscriptionEmailDate }
  | {
      kind: "BASIC_LATER";
      /** Dernier jour, compris, où la visio est ouverte. */ videoEnd: SubscriptionEmailDate;
    }
  | { kind: "BASIC_NOW" };

interface ContactVariable {
  /** Adresse de contact du produit, celle de la page « Confidentialité ». */
  contact: string;
}

interface TermsVariable {
  /** Adresse complète de la page « Conditions de l'abonnement », dans la langue de l'e-mail. */
  termsUrl: string;
}

interface PaymentVariables extends SubscriptionPrices, ContactVariable, TermsVariable {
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

/** Prix des deux formules, sur deux lignes. */
function plansText(
  locale: AppLocale,
  { basicMonthlyPrice, basicYearlyPrice, videoMonthlyPrice, videoYearlyPrice }: SubscriptionPrices,
): string {
  return fill(MESSAGES[locale].email.subscriptionPlans.prices, {
    basicMonthlyPrice,
    basicYearlyPrice,
    videoMonthlyPrice,
    videoYearlyPrice,
  });
}

function termsLineText(locale: AppLocale, { termsUrl }: TermsVariable): string {
  return fill(MESSAGES[locale].email.subscriptionTerms.line, { termsUrl });
}

/** Ce que disent la relance, la grâce et la suspension pour impayé : formules, consignes, conditions et contact. */
function paymentValues(locale: AppLocale, variables: PaymentVariables) {
  return {
    plans: plansText(locale, variables),
    plansNote: MESSAGES[locale].email.subscriptionPlans.note,
    instructions: variables.instructions,
    termsLine: termsLineText(locale, variables),
    contact: variables.contact,
  };
}

/** Ouverture de l'abonnement, aux comptes qui existaient avant. `date` : dernier jour de l'essai. */
export function buildSubscriptionOpenedEmail(
  locale: AppLocale,
  variables: SubscriptionPrices & ContactVariable & TermsVariable & { date: SubscriptionEmailDate },
): SubscriptionEmailText {
  return build(locale, MESSAGES[locale].email.subscriptionOpened, {
    date: formatFullDate(variables.date, locale),
    plans: plansText(locale, variables),
    termsLine: termsLineText(locale, variables),
    contact: variables.contact,
  });
}

/** Relance avant l'échéance : le même texte 7 jours et 1 jour avant. `date` : l'échéance. */
export function buildSubscriptionReminderEmail(
  locale: AppLocale,
  variables: PaymentVariables & { period: SubscriptionPeriodKind; date: SubscriptionEmailDate },
): SubscriptionEmailText {
  const template = MESSAGES[locale].email.subscriptionReminder;
  const isTrial = variables.period === "TRIAL";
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
      ...paymentValues(locale, variables),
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
  const { period, date, graceEnd } = variables;
  const template = MESSAGES[locale].email.subscriptionGrace;
  return build(locale, template, {
    intro: fill(period === "TRIAL" ? template.introTrial : template.introActive, {
      date: formatFullDate(date, locale),
      product: productName(locale),
    }),
    graceEnd: formatFullDate(graceEnd, locale),
    ...paymentValues(locale, variables),
  });
}

/** Suspension pour impayé. */
export function buildSubscriptionSuspendedEmail(
  locale: AppLocale,
  variables: PaymentVariables,
): SubscriptionEmailText {
  return build(locale, MESSAGES[locale].email.subscriptionSuspended, paymentValues(locale, variables));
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

function planLineText(locale: AppLocale, planLine: SubscriptionPlanLine): string {
  const template = MESSAGES[locale].email.subscriptionPaid;
  switch (planLine.kind) {
    case "VIDEO":
      return template.planVideo;
    case "VIDEO_LATER":
      return fill(template.planVideoLater, { videoStart: formatFullDate(planLine.videoStart, locale) });
    case "BASIC_LATER":
      return fill(template.planBasicLater, { videoEnd: formatFullDate(planLine.videoEnd, locale) });
    case "BASIC_NOW":
      return template.planBasicNow;
  }
}

/** Paiement noté : confirmation, qui ne remplace pas une facture. `date` : la nouvelle échéance. */
export function buildSubscriptionPaidEmail(
  locale: AppLocale,
  variables: ContactVariable & {
    /** Montant reçu, devise comprise. */
    amount: string;
    method: "BANK_TRANSFER" | "CASH";
    receivedOn: SubscriptionEmailDate;
    date: SubscriptionEmailDate;
    planLine: SubscriptionPlanLine;
    /** Le paiement ne rouvre pas les réservations d'un compte suspendu à la main : l'e-mail le dit. */
    isManuallySuspended: boolean;
  },
): SubscriptionEmailText {
  const { amount, method, receivedOn, date, planLine, contact, isManuallySuspended } = variables;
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
      planLine: planLineText(locale, planLine),
      stillClosed: fill(template.stillClosed, { contact }),
      contact,
    },
  );
}
