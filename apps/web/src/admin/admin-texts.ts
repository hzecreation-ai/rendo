import type { SubscriptionSettingName, SubscriptionState } from "@rdv/domain";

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
  },
  pageTitle: {
    verification: "Code de vérification · Rendo",
    list: "Professionnels · Rendo",
  },
  code: {
    help: "Ouvrez votre application d'authentification\u00A0: le code de Rendo s'y affiche.",
    useBackup: "Utiliser un code de secours",
    backupLabel: "Code de secours",
    useApp: "Utiliser le code de l'application",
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
  record: {
    dueDate: (date: string) => `Échéance\u00A0: ${date}`,
    suspendsOn: (date: string) => `Suspension le ${date} à 0\u00A0h`,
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
