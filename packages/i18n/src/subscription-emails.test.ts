import { describe, expect, it } from "vitest";
import {
  buildSubscriptionGraceEmail,
  buildSubscriptionOpenedEmail,
  buildSubscriptionPaidEmail,
  buildSubscriptionReminderEmail,
  buildSubscriptionSuspendedEmail,
  buildSubscriptionSuspendedManuallyEmail,
} from "./subscription-emails";

// Ticket 059-d : contenu exact des e-mails d'abonnement (avis du PO du 2026-12-28, partie 5). Prix et consignes en
// repères : jamais un montant ni une coordonnée, même faux. Espaces insécables écrites en échappement.
const PRICES = { monthlyPrice: "[prix au mois]", yearlyPrice: "[prix à l'année]" };
const INSTRUCTIONS = { instructions: "[consignes de paiement]" };
const CONTACT = { contact: "[adresse de contact]" };
const PAYMENT = { ...PRICES, ...INSTRUCTIONS, ...CONTACT };
const DUE = { date: { year: 2027, month: 2, dayOfMonth: 4 } };
const GRACE_END = { graceEnd: { year: 2027, month: 2, dayOfMonth: 11 } };
const PAID = {
  ...CONTACT,
  amount: "[prix]",
  receivedOn: { year: 2027, month: 2, dayOfMonth: 1 },
  date: { year: 2027, month: 3, dayOfMonth: 4 },
  isManuallySuspended: false,
};
/** « Rendo » isolé dans un texte arabe (U+2068 … U+2069, BUG-048). */
const RENDO_AR = "\u2068Rendo\u2069";

const lines = (...parts: string[]) => parts.join("\n");

describe("e-mails d'abonnement en français : contenu exact", () => {
  it("abonnement ouvert", () => {
    expect(buildSubscriptionOpenedEmail("fr", { ...PRICES, ...CONTACT, ...DUE })).toEqual({
      subject: "Rendo\u00A0: votre essai gratuit jusqu'au 4 février 2027",
      text: lines(
        "Bonjour,",
        "Rendo passe à l'abonnement.",
        "Vous avez 30 jours gratuits, jusqu'au 4 février 2027. Rien ne change d'ici là.",
        "Ensuite, l'abonnement coûte [prix au mois] par mois ou [prix à l'année] par an.",
        "Nous vous enverrons les consignes de paiement 7 jours avant cette date.",
        "Une question\u202F? Écrivez-nous à [adresse de contact].",
      ),
    });
  });

  it.each([
    [
      "TRIAL",
      "Votre essai gratuit prend fin le 4 février 2027",
      "Votre essai gratuit de Rendo prend fin le 4 février 2027.",
    ],
    [
      "ACTIVE",
      "Votre abonnement prend fin le 4 février 2027",
      "Votre abonnement à Rendo prend fin le 4 février 2027.",
    ],
  ] as const)("relance (%s)", (period, subject, intro) => {
    expect(buildSubscriptionReminderEmail("fr", { ...PAYMENT, ...DUE, period })).toEqual({
      subject,
      text: lines(
        "Bonjour,",
        intro,
        "Pour continuer\u00A0: [prix au mois] pour un mois, ou [prix à l'année] pour un an.",
        "[consignes de paiement]",
        "Payer en avance ne vous fait perdre aucun jour.",
        "Si vous avez déjà payé, ignorez ce message\u00A0: nous noterons votre paiement.",
        "Une question\u202F? Écrivez-nous à [adresse de contact].",
      ),
    });
  });

  it.each([
    ["TRIAL", "Votre essai gratuit de Rendo a pris fin le 4 février 2027."],
    ["ACTIVE", "Votre abonnement à Rendo a pris fin le 4 février 2027."],
  ] as const)("grâce (%s)", (period, intro) => {
    expect(buildSubscriptionGraceEmail("fr", { ...PAYMENT, ...DUE, ...GRACE_END, period })).toEqual({
      subject: "Vos clients peuvent réserver jusqu'au 11 février 2027",
      text: lines(
        "Bonjour,",
        intro,
        "Nous n'avons pas encore noté de paiement. Vos clients peuvent réserver jusqu'au 11 février 2027.",
        "Ensuite, les nouvelles réservations s'arrêteront. Vos rendez-vous déjà pris et leurs rappels seront maintenus.",
        "Pour continuer\u00A0: [prix au mois] pour un mois, ou [prix à l'année] pour un an.",
        "[consignes de paiement]",
        "Si vous avez déjà payé, écrivez-nous à [adresse de contact].",
      ),
    });
  });

  it("suspendu pour impayé", () => {
    expect(buildSubscriptionSuspendedEmail("fr", PAYMENT)).toEqual({
      subject: "Les nouvelles réservations sont arrêtées",
      text: lines(
        "Bonjour,",
        "Nous n'avons pas noté de paiement pour votre abonnement à Rendo.",
        "Vos clients ne peuvent plus prendre de nouveau rendez-vous. Votre page ne leur dit pas pourquoi.",
        "Vos rendez-vous déjà pris et leurs rappels sont maintenus.",
        "Pour rouvrir les réservations\u00A0: [prix au mois] pour un mois, ou [prix à l'année] pour un an.",
        "[consignes de paiement]",
        "Si vous avez déjà payé, écrivez-nous à [adresse de contact].",
      ),
    });
  });

  it("suspendu à la main", () => {
    expect(buildSubscriptionSuspendedManuallyEmail("fr", CONTACT)).toEqual({
      subject: "Les nouvelles réservations sont arrêtées",
      text: lines(
        "Bonjour,",
        "Nous avons arrêté les nouvelles réservations sur votre page Rendo.",
        "Vos rendez-vous déjà pris et leurs rappels sont maintenus.",
        "Pour en parler avec nous, écrivez à [adresse de contact].",
      ),
    });
  });

  it.each([
    ["BANK_TRANSFER", "par virement"],
    ["CASH", "en espèces"],
  ] as const)("paiement reçu (%s) : ne remplace pas une facture", (method, words) => {
    expect(buildSubscriptionPaidEmail("fr", { ...PAID, method })).toEqual({
      subject: "Paiement reçu\u00A0: votre abonnement jusqu'au 4 mars 2027",
      text: lines(
        "Bonjour,",
        `Nous avons reçu votre paiement\u00A0: [prix], ${words}, le 1er février 2027.`,
        "Votre abonnement à Rendo est valable jusqu'au 4 mars 2027.",
        "Ce message confirme votre paiement. Il ne remplace pas une facture.",
        "Une erreur\u202F? Écrivez-nous à [adresse de contact].",
      ),
    });
  });

  it("paiement reçu, compte suspendu à la main : une ligne de plus, après l'échéance", () => {
    const { text } = buildSubscriptionPaidEmail("fr", { ...PAID, method: "CASH", isManuallySuspended: true });
    expect(text.split("\n").slice(2, 5)).toEqual([
      "Votre abonnement à Rendo est valable jusqu'au 4 mars 2027.",
      "Les nouvelles réservations restent arrêtées\u00A0: écrivez-nous à [adresse de contact].",
      "Ce message confirme votre paiement. Il ne remplace pas une facture.",
    ]);
  });
});

describe("e-mails d'abonnement en arabe : contenu exact, « Rendo » isolé", () => {
  it("abonnement ouvert", () => {
    expect(buildSubscriptionOpenedEmail("ar", { ...PRICES, ...CONTACT, ...DUE })).toEqual({
      subject: `${RENDO_AR}: تجربتكم المجانية إلى غاية 4 فبراير 2027`,
      text: lines(
        "مرحبًا،",
        `يصبح ${RENDO_AR} باشتراك.`,
        "لديكم 30 يومًا مجانًا، إلى غاية 4 فبراير 2027. لا يتغير أي شيء قبل ذلك.",
        "بعد ذلك، ثمن الاشتراك هو [prix au mois] في الشهر أو [prix à l'année] في السنة.",
        "سنرسل إليكم تعليمات الأداء قبل 7 أيام من هذا التاريخ.",
        "لديكم سؤال؟ راسلونا على [adresse de contact].",
      ),
    });
  });

  it.each([
    [
      "TRIAL",
      "تنتهي تجربتكم المجانية في 4 فبراير 2027",
      `تنتهي تجربتكم المجانية في ${RENDO_AR} في 4 فبراير 2027.`,
    ],
    ["ACTIVE", "ينتهي اشتراككم في 4 فبراير 2027", `ينتهي اشتراككم في ${RENDO_AR} في 4 فبراير 2027.`],
  ] as const)("relance (%s)", (period, subject, intro) => {
    expect(buildSubscriptionReminderEmail("ar", { ...PAYMENT, ...DUE, period })).toEqual({
      subject,
      text: lines(
        "مرحبًا،",
        intro,
        "للاستمرار: [prix au mois] لشهر واحد، أو [prix à l'année] لسنة كاملة.",
        "[consignes de paiement]",
        "الأداء المسبق لا يُفقدكم أي يوم.",
        "إذا سبق لكم الأداء، تجاهلوا هذه الرسالة: سنسجّل أداءكم.",
        "لديكم سؤال؟ راسلونا على [adresse de contact].",
      ),
    });
  });

  it.each([
    ["TRIAL", `انتهت تجربتكم المجانية في ${RENDO_AR} في 4 فبراير 2027.`],
    ["ACTIVE", `انتهى اشتراككم في ${RENDO_AR} في 4 فبراير 2027.`],
  ] as const)("grâce (%s)", (period, intro) => {
    expect(buildSubscriptionGraceEmail("ar", { ...PAYMENT, ...DUE, ...GRACE_END, period })).toEqual({
      subject: "يمكن لزبائنكم الحجز إلى غاية 11 فبراير 2027",
      text: lines(
        "مرحبًا،",
        intro,
        "لم نسجّل أي أداء بعد. يمكن لزبائنكم الحجز إلى غاية 11 فبراير 2027.",
        "بعد ذلك، ستتوقف الحجوزات الجديدة. وستستمر المواعيد المحجوزة سابقًا وتذكيراتها.",
        "للاستمرار: [prix au mois] لشهر واحد، أو [prix à l'année] لسنة كاملة.",
        "[consignes de paiement]",
        "إذا سبق لكم الأداء، راسلونا على [adresse de contact].",
      ),
    });
  });

  it("suspendu pour impayé", () => {
    expect(buildSubscriptionSuspendedEmail("ar", PAYMENT)).toEqual({
      subject: "توقفت الحجوزات الجديدة",
      text: lines(
        "مرحبًا،",
        `لم نسجّل أي أداء لاشتراككم في ${RENDO_AR}.`,
        "لم يعد بإمكان زبائنكم حجز مواعيد جديدة. لا تذكر صفحتكم السبب.",
        "المواعيد المحجوزة سابقًا وتذكيراتها مستمرة.",
        "لاستئناف الحجوزات: [prix au mois] لشهر واحد، أو [prix à l'année] لسنة كاملة.",
        "[consignes de paiement]",
        "إذا سبق لكم الأداء، راسلونا على [adresse de contact].",
      ),
    });
  });

  it("suspendu à la main", () => {
    expect(buildSubscriptionSuspendedManuallyEmail("ar", CONTACT)).toEqual({
      subject: "توقفت الحجوزات الجديدة",
      text: lines(
        "مرحبًا،",
        `أوقفنا الحجوزات الجديدة على صفحتكم في ${RENDO_AR}.`,
        "المواعيد المحجوزة سابقًا وتذكيراتها مستمرة.",
        "للتواصل معنا بهذا الشأن، راسلونا على [adresse de contact].",
      ),
    });
  });

  it.each([
    ["BANK_TRANSFER", "بتحويل بنكي"],
    ["CASH", "نقدًا"],
  ] as const)("paiement reçu (%s), compte suspendu à la main ou non", (method, words) => {
    const start = [
      "مرحبًا،",
      `توصلنا بأدائكم: [prix]، ${words}، في 1 فبراير 2027.`,
      `اشتراككم في ${RENDO_AR} صالح إلى غاية 4 مارس 2027.`,
    ];
    const end = [
      "تؤكد هذه الرسالة أداءكم، ولا تعوّض الفاتورة.",
      "هل هناك خطأ؟ راسلونا على [adresse de contact].",
    ];
    expect(buildSubscriptionPaidEmail("ar", { ...PAID, method })).toEqual({
      subject: "توصلنا بأدائكم: اشتراككم صالح إلى غاية 4 مارس 2027",
      text: lines(...start, ...end),
    });
    expect(buildSubscriptionPaidEmail("ar", { ...PAID, method, isManuallySuspended: true }).text).toBe(
      lines(...start, "تبقى الحجوزات الجديدة متوقفة: راسلونا على [adresse de contact].", ...end),
    );
  });
});

describe("valeurs reçues", () => {
  it("consignes sur plusieurs lignes, avec « $& » et « {date} » : recopiées telles quelles", () => {
    const instructions = "[consignes de paiement]\n$& {date} {contact}";
    for (const locale of ["fr", "ar"] as const) {
      const { text } = buildSubscriptionReminderEmail(locale, {
        ...PAYMENT,
        ...DUE,
        period: "TRIAL",
        instructions,
      });
      expect(text).toContain(`\n${instructions}\n`);
    }
  });
});
