import type { AdminUnsentNotice } from "@rdv/db";
import type { Locale, SubscriptionPlan, SubscriptionSettingName, SubscriptionState } from "@rdv/domain";

/**
 * Textes de l'administration, en français seulement (ADR 010, partie 4) : hors de `packages/i18n`, dont chaque clé
 * existe dans les deux langues. Fixés par le PO : `docs/revues/2026-12-28-admin-abonnement-po.md`, parties 7 et 7.1, et
 * l'avis sur les deux formules, partie 6. Lu par le serveur seulement : les composants du navigateur reçoivent leurs
 * textes en propriétés.
 *
 * `\u00A0` : espace insécable avant « : » et entre un nombre et son unité ; `\u202F` : fine insécable.
 */
export const ADMIN_TEXTS = {
  /** Textes déjà employés ailleurs, mot pour mot (`admin-texts.test.ts` les compare aux traductions). */
  shared: {
    productName: "Rendo",
    menuLabel: "Menu principal",
    signOut: "Se déconnecter",
    loading: "Chargement…",
    offline: "Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez.",
    genericError: "Une erreur est survenue. Réessayez dans un instant.",
    retry: "Réessayer",
    codeTitle: "Saisissez votre code",
    codeLabel: "Code à 6 chiffres",
    submit: "Continuer",
    checking: "Vérification…",
    wrongCode: "Ce code ne correspond pas. Vérifiez-le, puis réessayez.",
    email: "Adresse e-mail",
    phone: "Numéro WhatsApp",
    language: "Langue",
    thisMonth: "Ce mois-ci",
    allTime: "Depuis le début",
    saving: "Enregistrement…",
    saved: "Vos changements sont enregistrés.",
    saveFailed: "Vos changements n'ont pas pu être enregistrés. Réessayez dans un instant.",
  },
  pageTitle: {
    verification: "Code de vérification · Rendo",
    list: "Professionnels · Rendo",
    record: (name: string) => `${name} · Rendo`,
    journal: "Journal · Rendo",
    action: (action: string, name: string) => `${action} · ${name}`,
  },
  code: {
    help: "Ouvrez votre application d'authentification\u00A0: le code de Rendo s'y affiche.",
    useBackup: "Utiliser un code de secours",
    backupLabel: "Code de secours",
    useApp: "Utiliser le code de l'application",
    again: "Pour enregistrer, saisissez un nouveau code. Votre saisie est gardée.",
    error: {
      empty: "Saisissez les 6 chiffres affichés par l'application.",
      backupEmpty: "Saisissez un code de secours.",
      backupWrong: "Ce code de secours ne correspond pas, ou il a déjà servi.",
      tooMany: "Trop d'essais. Réessayez un peu plus tard.",
    },
  },
  setup: {
    title: "Reliez votre application",
    startNew:
      "Préparez votre téléphone, avec une application d'authentification installée, et de quoi noter vos codes de " +
      "secours.",
    startReplace:
      "Un second facteur est déjà en place. Dès que vous continuez, il ne marchera plus, ni ses codes de secours. " +
      "Préparez votre téléphone et de quoi noter les nouveaux codes.",
    help:
      "Ajoutez Rendo à votre application d'authentification\u00A0: ouvrez le lien sur votre téléphone, ou recopiez la " +
      "clé. Saisissez ensuite le code affiché.",
    openApp: "Ouvrir l'application d'authentification",
    keyLabel: "Clé à recopier",
    notAllowed:
      "Le second facteur n'est pas en place. Autorisez sa mise en place dans les réglages de l'hébergeur, puis " +
      "rechargez cette page.",
  },
  backupCodes: {
    title: "Vos codes de secours",
    help:
      "Notez-les maintenant, ailleurs que sur ce téléphone\u00A0: ils ne seront plus affichés. Chacun sert une seule " +
      "fois, si vous n'avez plus votre application.",
  },
  list: {
    title: "Professionnels",
    search: "Nom, e-mail ou numéro",
    empty: "Aucun professionnel pour le moment.",
    noResult: "Aucun professionnel ne correspond.",
    resultCountOne: "1 professionnel correspond.",
    /** `{count}` est remplacé dans le navigateur : une fonction ne peut pas lui être envoyée. */
    resultCountMany: "{count} professionnels correspondent.",
  },
  status: {
    NOT_OPEN: "Pas encore ouvert",
    TRIAL: "Essai",
    ACTIVE: "Actif",
    GRACE: "En grâce",
    SUSPENDED_UNPAID: "Suspendu (impayé)",
    SUSPENDED_MANUALLY: "Suspendu à la main",
    DELETING: "En suppression",
  } satisfies Record<SubscriptionState, string>,
  plan: { WITHOUT_VIDEO: "Sans visio", WITH_VIDEO: "Avec visio" } satisfies Record<SubscriptionPlan, string>,
  record: {
    dueDate: (date: string) => `Échéance\u00A0: ${date}`,
    suspendsOn: (date: string) => `Suspension le ${date} à 0\u00A0h`,
    job: "Métier",
    createdOn: "Compte créé le",
    /** En français, comme le reste de l'administration : « Arabe », pas le nom que la langue se donne. */
    languages: { fr: "Français", ar: "Arabe" } satisfies Record<Locale, string>,
    /** À côté du numéro déclaré, tant qu'aucun code WhatsApp ne l'a prouvé. */
    phoneUnverified: "Pas encore vérifié",
    plan: (plan: string) => `Formule\u00A0: ${plan}`,
    planThen: (plan: string, date: string, nextPlan: string) =>
      `Formule\u00A0: ${plan} jusqu'au ${date}, puis ${nextPlan}`,
    planTrial: "Visio comprise pendant l'essai",
    /** `date` : jour de l'essai manqué. Toujours connue ; sans elle, la phrase reste lisible. */
    emailFailed: (date: string | null, email: string) =>
      `E-mail non envoyé${date === null ? "" : ` le ${date}`}\u00A0: ${email}.`,
    /** Résultat inconnu : à ne pas confondre avec un échec. */
    emailUnconfirmed: (date: string | null, email: string) =>
      `Envoi d'e-mail non confirmé${date === null ? "" : ` le ${date}`}\u00A0: ${email}. Il est peut-être parti.`,
    deleting: "Compte en cours de suppression\u00A0: aucune action possible.",
    countersCaption: "Messages WhatsApp, minutes de visio (par participant)",
    whatsAppMessages: "Messages WhatsApp",
    videoMinutes: "Minutes de visio (par participant)",
  },
  /** Nom court de l'e-mail, dans `record.emailFailed` et `.emailUnconfirmed` : ni son objet, ni l'adresse. */
  emailName: {
    OPENED: "abonnement ouvert",
    REMINDER_7: "relance 7 jours avant l'échéance",
    REMINDER_1: "relance la veille de l'échéance",
    GRACE: "début de la grâce",
    SUSPENDED_UNPAID: "suspension pour impayé",
    SUSPENDED_MANUALLY: "suspension à la main",
    PAYMENT_RECEIVED: "paiement reçu",
  } satisfies Record<AdminUnsentNotice["kind"], string>,
  /** Ce qui a été fait : mêmes mots dans l'historique et le journal, jamais le nom du bouton. */
  entry: {
    paymentOneMonth: "Paiement · 1\u00A0mois",
    paymentOneYear: "Paiement · 1\u00A0an",
    /** `null` : la ligne a été effacée avec le compte, le journal n'en garde pas la durée. */
    extension: (days: number | null) =>
      days === null ? "Prolongation" : `Prolongation · ${days}\u00A0jour${days === 1 ? "" : "s"}`,
    videoActivated: "Visio activée",
    voided: "Ligne annulée",
    suspension: "Suspension",
    reactivation: "Réactivation",
    accessOpened: "Accès ouvert",
    codeRefused: "Code refusé",
    secondFactorSet: "Second facteur mis en place",
  },
  /** Motif d'une action (annuler, prolonger, suspendre, activer la visio). */
  reason: { label: "Motif (visible ici seulement)", required: "Indiquez un motif." },
  error: {
    changed: "La situation de ce compte a changé. Rien n'a été enregistré. Vérifiez-la, puis recommencez.",
    textTooLong: (max: number) => `Raccourcissez ce texte\u00A0: ${max} caractères au plus.`,
  },
  payment: {
    action: "Noter un paiement",
    plan: "Formule",
    duration: "Durée",
    months: { 1: "1\u00A0mois", 12: "1\u00A0an" },
    amount: "Montant reçu (DH)",
    methodLabel: "Moyen",
    method: { BANK_TRANSFER: "Virement", CASH: "Espèces" },
    /** Étiquette du champ ; `receivedOn` est la ligne de l'historique. */
    receivedOnLabel: "Reçu le",
    receivedOn: (date: string) => `Reçu le ${date}`,
    note: "Note (facultatif)",
    noteHelp: "N'écrivez pas de coordonnées bancaires ici.",
    preview: (before: string, after: string, status: string) =>
      `Échéance\u00A0: ${before} → ${after}. État\u00A0: ${status}.`,
    manualWarning: "Ce compte est suspendu à la main. Le paiement ne rouvrira pas les réservations.",
    videoCloses:
      "Dès l'enregistrement, ses clients ne pourront plus réserver en visio. Les visios déjà réservées auront lieu.",
    submit: "Enregistrer le paiement",
    error: {
      plan: "Choisissez la formule.",
      duration: "Choisissez la durée.",
      method: "Choisissez le moyen de paiement.",
      amount: "Indiquez un montant supérieur à 0.",
      amountFormat: "Écrivez le montant en chiffres, avec deux décimales au plus.",
      amountTooHigh: "Indiquez un montant de 100\u202F000\u00A0DH au plus.",
      future: "La date de réception ne peut pas être dans le futur.",
      tooEarly: "La date de réception est antérieure à la création du compte.",
      date: "Indiquez la date de réception.",
    },
  },
  cancelEntry: {
    action: "Annuler cette ligne",
    preview: (date: string, status: string) => `L'échéance reviendra au ${date}. État\u00A0: ${status}.`,
    /** Annulation d'une activation de la visio. */
    dueUnchanged: (status: string) => `L'échéance ne change pas. État\u00A0: ${status}.`,
    suspends: "Ce compte sera suspendu aussitôt.",
    videoCloses:
      "Dès l'annulation, ses clients ne pourront plus réserver en visio. Les visios déjà réservées auront lieu.",
    emailMayFollow:
      "Un e-mail sur cette situation peut partir au professionnel dans les minutes qui suivent. Pour corriger une " +
      "erreur, notez tout de suite la bonne ligne.",
    submit: "Oui, annuler la ligne",
  },
  extend: {
    action: "Prolonger",
    days: "Nombre de jours (1 à 365)",
    submit: (date: string) => `Prolonger jusqu'au ${date}`,
    error: { days: "Indiquez un nombre de jours entre 1 et 365." },
  },
  suspend: {
    action: "Suspendre",
    effect:
      "Plus de nouvelles réservations. Les rendez-vous déjà pris et leurs rappels sont maintenus. Le professionnel est " +
      "prévenu par e-mail, sans le motif.",
    submit: "Oui, suspendre",
  },
  /** Le bouton de l'écran reprend le nom de l'action. */
  reactivate: {
    action: "Réactiver",
    effect: "Les réservations rouvriront aussitôt.",
    noEmail: "Aucun e-mail ne part au professionnel.",
    /** À la place de `noEmail`, si la tâche planifiée peut écrire à propos de l'échéance. */
    emailMayFollow:
      "Rendo n'annonce pas la réactivation au professionnel. Un e-mail sur son échéance peut partir dans les minutes " +
      "qui suivent.",
    stillUnpaid: "Ce compte restera suspendu pour impayé. Notez un paiement ou prolongez-le.",
  },
  video: {
    action: "Activer la visio",
    effect: (date: string) =>
      `La visio s'ouvre dès aujourd'hui, jusqu'au ${date}. L'échéance ne change pas. Aucun e-mail ne part au ` +
      "professionnel.",
    /** Essai, ou période avec visio, suivi d'une période « Sans visio » déjà payée. */
    effectAlreadyOpen: (date: string) =>
      `La visio est déjà ouverte\u00A0: elle le restera jusqu'au ${date}. L'échéance ne change pas. Aucun e-mail ne ` +
      "part au professionnel.",
    reasonHelp:
      "Par exemple\u00A0: complément réglé en espèces, avec le montant et la date. N'écrivez pas de coordonnées " +
      "bancaires ici.",
    submit: (date: string) => `Activer la visio jusqu'au ${date}`,
  },
  history: {
    title: "Historique",
    empty: "Aucune action pour le moment.",
    /** Sur une ligne annulée seulement, avant `voidedOn` : sans ce mot, deux dates se suivraient sans se distinguer. */
    recordedOn: (date: string) => `Noté le ${date}`,
    voidedOn: (date: string) => `Annulé le ${date}`,
  },
  journal: {
    title: "Journal",
    empty: "Aucune action pour le moment.",
    older: "Plus anciennes",
    newer: "Plus récentes",
    erasedAccount: "Compte effacé",
  },
  opening: {
    notOpen: "L'abonnement n'est pas encore ouvert\u00A0: aucun essai ne court.",
    missing: (fields: string) => `Pour l'ouvrir, il manque\u00A0: ${fields}.`,
    scheduled: (date: string) => `Ouverture prévue le ${date}.`,
    openSince: (date: string) => `Abonnement ouvert depuis le ${date}.`,
    suspendedByDate: (count: number) =>
      `${count === 1 ? "1 compte est suspendu" : `${count} comptes sont suspendus`} pour impayé. Si ce nombre vous ` +
      "surprend, vérifiez la date d'ouverture dans les réglages de l'hébergeur.",
    field: {
      SUBSCRIPTION_STARTS_ON: "la date d'ouverture",
      SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES: "le prix au mois sans visio",
      SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES: "le prix à l'année sans visio",
      SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES: "le prix au mois avec visio",
      SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES: "le prix à l'année avec visio",
      SUBSCRIPTION_INSTRUCTIONS_FR: "les consignes en français",
      SUBSCRIPTION_INSTRUCTIONS_AR: "les consignes en arabe",
    } satisfies Record<SubscriptionSettingName, string>,
    prices: {
      title: "Prix lus dans les réglages",
      basic: (monthly: string, yearly: string) => `Sans visio\u00A0: ${monthly} par mois, ${yearly} par an`,
      video: (monthly: string, yearly: string) => `Avec visio\u00A0: ${monthly} par mois, ${yearly} par an`,
      missing: "[absent ou illisible]",
    },
  },
} as const;
