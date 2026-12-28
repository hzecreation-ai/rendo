import { describe, expect, it } from "vitest";
import { MESSAGES } from "./messages";
import {
  buildSubscriptionGraceEmail,
  buildSubscriptionOpenedEmail,
  buildSubscriptionPaidEmail,
  buildSubscriptionReminderEmail,
  buildSubscriptionSuspendedEmail,
  buildSubscriptionSuspendedManuallyEmail,
} from "./subscription-emails";

// Ticket 059-d : contenu exact des e-mails d'abonnement (avis du PO du 2026-12-28 :
// partie 5, puis partie 2 de l'avis sur les deux formules). Prix et consignes en
// repères : jamais un montant ni une coordonnée, même faux. Espaces insécables écrites en échappement.
const PRICES = {
  basicMonthlyPrice: "[prix 1]",
  basicYearlyPrice: "[prix 2]",
  videoMonthlyPrice: "[prix 3]",
  videoYearlyPrice: "[prix 4]",
};
const INSTRUCTIONS = { instructions: "[consignes de paiement]" };
/** Une ligne vide avant et après les consignes (recette PO du 2026-12-28). */
const INSTRUCTIONS_BLOCK = ["", "[consignes de paiement]", ""];
const CONTACT = { contact: "[adresse de contact]" };
const TERMS = { termsUrl: "[adresse des conditions]" };
const PAYMENT = { ...PRICES, ...INSTRUCTIONS, ...CONTACT, ...TERMS };
/** Ticket 059-p (CA4) : seule sur sa ligne, avant la dernière. */
const TERMS_FR = "Avant de payer, lisez les conditions de l'abonnement\u00A0: [adresse des conditions]";
const TERMS_AR = "قبل الأداء، اطلعوا على شروط الاشتراك: [adresse des conditions]";
const DUE = { date: { year: 2027, month: 2, dayOfMonth: 4 } };
const GRACE_END = { graceEnd: { year: 2027, month: 2, dayOfMonth: 11 } };
const PAID = {
  ...CONTACT,
  amount: "[prix]",
  receivedOn: { year: 2027, month: 2, dayOfMonth: 1 },
  date: { year: 2027, month: 3, dayOfMonth: 4 },
  planLine: { kind: "VIDEO" as const },
  isManuallySuspended: false,
};
/** « Rendo » isolé dans un texte arabe (U+2068 … U+2069, BUG-048). */
const RENDO_AR = "\u2068Rendo\u2069";

const lines = (...parts: string[]) => parts.join("\n");

const PLANS_FR = [
  "",
  "Sans visio (rendez-vous sur place seulement)\u00A0: [prix 1] pour un mois, ou [prix 2] pour un an.",
  "Avec visio (sur place et en visio)\u00A0: [prix 3] pour un mois, ou [prix 4] pour un an.",
  "",
];
const PLANS_NOTE_FR = [
  "Dites-nous la formule choisie en payant.",
  "Sans visio, vos plages en visio seront fermées aux nouvelles réservations. Vos visios déjà réservées auront lieu.",
];
const PLANS_AR = [
  "",
  "بدون فيديو (مواعيد حضورية فقط): [prix 1] لشهر واحد، أو [prix 2] لسنة كاملة.",
  "مع الفيديو (حضوريًا وعبر الفيديو): [prix 3] لشهر واحد، أو [prix 4] لسنة كاملة.",
  "",
];
const PLANS_NOTE_AR = [
  "أخبرونا بالصيغة التي اخترتموها عند الأداء.",
  "بدون فيديو، ستُغلق فترات الفيديو أمام الحجوزات الجديدة. أما مواعيد الفيديو المحجوزة سابقًا فستتم.",
];

describe("e-mails d'abonnement en français : contenu exact", () => {
  it("abonnement ouvert", () => {
    expect(buildSubscriptionOpenedEmail("fr", { ...PRICES, ...CONTACT, ...TERMS, ...DUE })).toEqual({
      subject: "Rendo\u00A0: votre essai gratuit jusqu'au 4 février 2027",
      text: lines(
        "Bonjour,",
        "Rendo passe à l'abonnement.",
        "Vous avez 30 jours gratuits, visio comprise, jusqu'au 4 février 2027. Rien ne change d'ici là.",
        "Ensuite, vous choisirez l'une des deux formules\u00A0:",
        ...PLANS_FR,
        "Nous vous enverrons les consignes de paiement 7 jours avant cette date.",
        TERMS_FR,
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
        "Pour continuer, choisissez votre formule\u00A0:",
        ...PLANS_FR,
        ...PLANS_NOTE_FR,
        ...INSTRUCTIONS_BLOCK,
        "Payer en avance ne vous fait perdre aucun jour.",
        "Si vous avez déjà payé, ignorez ce message\u00A0: nous noterons votre paiement.",
        TERMS_FR,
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
        "Pour continuer, choisissez votre formule\u00A0:",
        ...PLANS_FR,
        ...PLANS_NOTE_FR,
        ...INSTRUCTIONS_BLOCK,
        TERMS_FR,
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
        "Pour rouvrir les réservations, choisissez votre formule\u00A0:",
        ...PLANS_FR,
        ...PLANS_NOTE_FR,
        ...INSTRUCTIONS_BLOCK,
        TERMS_FR,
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
        "Formule\u00A0: avec visio.",
        "Ce message confirme votre paiement. Il ne remplace pas une facture.",
        "Une erreur\u202F? Écrivez-nous à [adresse de contact].",
      ),
    });
  });

  it("paiement reçu, compte suspendu à la main : une ligne de plus, après la formule", () => {
    const { text } = buildSubscriptionPaidEmail("fr", { ...PAID, method: "CASH", isManuallySuspended: true });
    expect(text.split("\n").slice(2, 6)).toEqual([
      "Votre abonnement à Rendo est valable jusqu'au 4 mars 2027.",
      "Formule\u00A0: avec visio.",
      "Les nouvelles réservations restent arrêtées\u00A0: écrivez-nous à [adresse de contact].",
      "Ce message confirme votre paiement. Il ne remplace pas une facture.",
    ]);
  });
});

describe("e-mails d'abonnement en arabe : contenu exact, « Rendo » isolé", () => {
  it("abonnement ouvert", () => {
    expect(buildSubscriptionOpenedEmail("ar", { ...PRICES, ...CONTACT, ...TERMS, ...DUE })).toEqual({
      subject: `${RENDO_AR}: تجربتكم المجانية إلى غاية 4 فبراير 2027`,
      text: lines(
        "مرحبًا،",
        `يصبح ${RENDO_AR} باشتراك.`,
        "لديكم 30 يومًا مجانًا، بما فيها الفيديو، إلى غاية 4 فبراير 2027. لا يتغير أي شيء قبل ذلك.",
        "بعد ذلك، ستختارون إحدى الصيغتين:",
        ...PLANS_AR,
        "سنرسل إليكم تعليمات الأداء قبل 7 أيام من هذا التاريخ.",
        TERMS_AR,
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
        "للاستمرار، اختاروا صيغتكم:",
        ...PLANS_AR,
        ...PLANS_NOTE_AR,
        ...INSTRUCTIONS_BLOCK,
        "الأداء المسبق لا يُفقدكم أي يوم.",
        "إذا سبق لكم الأداء، تجاهلوا هذه الرسالة: سنسجّل أداءكم.",
        TERMS_AR,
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
        "للاستمرار، اختاروا صيغتكم:",
        ...PLANS_AR,
        ...PLANS_NOTE_AR,
        ...INSTRUCTIONS_BLOCK,
        TERMS_AR,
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
        "لاستئناف الحجوزات، اختاروا صيغتكم:",
        ...PLANS_AR,
        ...PLANS_NOTE_AR,
        ...INSTRUCTIONS_BLOCK,
        TERMS_AR,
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
      "الصيغة: مع الفيديو.",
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

describe("paiement reçu : phrase sur la formule (décision 59)", () => {
  const MARCH_5 = { year: 2027, month: 3, dayOfMonth: 5 };
  it.each([
    [{ kind: "VIDEO" }, "Formule\u00A0: avec visio.", "الصيغة: مع الفيديو."],
    [
      { kind: "VIDEO_LATER", videoStart: MARCH_5 },
      "Formule\u00A0: avec visio, à partir du 5 mars 2027.",
      "الصيغة: مع الفيديو، ابتداءً من 5 مارس 2027.",
    ],
    [
      { kind: "BASIC_LATER", videoEnd: MARCH_5 },
      "Formule\u00A0: sans visio. La visio reste ouverte jusqu'au 5 mars 2027. Ensuite, vos plages en visio seront fermées\u00A0: pensez à vérifier «\u00A0Vos créneaux\u00A0». Vos visios déjà réservées auront lieu.",
      "الصيغة: بدون فيديو. يبقى الفيديو مفتوحًا إلى غاية 5 مارس 2027. بعد ذلك، ستُغلق فترات الفيديو: يُرجى مراجعة «أوقاتكم المتاحة». أما مواعيد الفيديو المحجوزة سابقًا فستتم.",
    ],
    [
      { kind: "BASIC_NOW" },
      "Formule\u00A0: sans visio. Vos plages en visio sont fermées\u00A0: pensez à vérifier «\u00A0Vos créneaux\u00A0». Vos visios déjà réservées auront lieu.",
      "الصيغة: بدون فيديو. فترات الفيديو مغلقة: يُرجى مراجعة «أوقاتكم المتاحة». أما مواعيد الفيديو المحجوزة سابقًا فستتم.",
    ],
  ] as const)("%o", (planLine, french, arabic) => {
    const line = (locale: "fr" | "ar") =>
      buildSubscriptionPaidEmail(locale, { ...PAID, method: "CASH", planLine }).text.split("\n")[3];
    expect(line("fr")).toBe(french);
    expect(line("ar")).toBe(arabic);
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
      expect(text).toContain(`\n\n${instructions}\n\n`);
    }
  });
});

describe("conditions de l'abonnement (ticket 059-p, CA4)", () => {
  it.each(["fr", "ar"] as const)(
    "%s : aucun lien dans « suspendu à la main » ni « paiement reçu »",
    (locale) => {
      const { line } = MESSAGES[locale].email.subscriptionTerms;
      const start = line.split("{termsUrl}")[0] ?? "";
      expect(start.length).toBeGreaterThan(10);
      expect(buildSubscriptionSuspendedManuallyEmail(locale, CONTACT).text).not.toContain(start);
      expect(buildSubscriptionPaidEmail(locale, { ...PAID, method: "CASH" }).text).not.toContain(start);
      expect(buildSubscriptionSuspendedEmail(locale, PAYMENT).text).toContain(start);
    },
  );
});
