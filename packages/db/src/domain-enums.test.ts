import type {
  AppointmentMode as DomainAppointmentMode,
  AppointmentStatus as DomainAppointmentStatus,
  AuthCodeMessageStatus as DomainAuthCodeMessageStatus,
  CancelledBy as DomainCancelledBy,
  Locale as DomainLocale,
  ReminderKind as DomainReminderKind,
  ReminderStatus as DomainReminderStatus,
  SubscriptionEntry as DomainSubscriptionEntry,
  SubscriptionFacts as DomainSubscriptionFacts,
  SubscriptionPlan as DomainSubscriptionPlan,
  SubscriptionState as DomainSubscriptionState,
  UsageKind as DomainUsageKind,
} from "@rdv/domain";
import { SUBSCRIPTION_PLANS, getSubscriptionStatus } from "@rdv/domain";
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  AdminActionKind,
  AppointmentMode,
  AppointmentStatus,
  AuthCodeMessageStatus,
  CancelledBy,
  Currency,
  Locale,
  PaymentMethod,
  ReminderKind,
  ReminderStatus,
  type StoredSubscriptionFacts,
  SubscriptionEntryKind,
  SubscriptionNoticeKind,
  SubscriptionNoticeStatus,
  SubscriptionPlan,
  SubscriptionState,
  UsageKind,
} from "./index";

// Garde-fou du ticket 038 : les types de `@rdv/domain` ont exactement les valeurs des énumérations Prisma
// (ticket 002). Le test vit ici, car `domain` ne dépend de rien (architecture, partie 4) alors que `db`
// peut lire `domain`.
//
// Deux vérifications se complètent :
// - les objets ci-dessous sont des listes exhaustives des valeurs du domaine (`satisfies Record<…>`) : une
//   valeur ajoutée ou retirée côté domaine sans être reportée ici fait échouer `pnpm typecheck` ;
// - les tests comparent ces listes aux valeurs Prisma, à l'exécution et au niveau des types : une valeur
//   ajoutée ou retirée dans `schema.prisma` fait échouer `pnpm test` et `pnpm typecheck`.

/** Statut calculé, jamais enregistré (ticket 004, CA1) : seule différence voulue avec Prisma. */
type ComputedOnlyStatus = "COMPLETED";

const DOMAIN_APPOINTMENT_MODES = { VIDEO: true, IN_PERSON: true } satisfies Record<
  DomainAppointmentMode,
  true
>;

const DOMAIN_LOCALES = { fr: true, ar: true } satisfies Record<DomainLocale, true>;

const DOMAIN_STORED_APPOINTMENT_STATUSES = {
  BOOKED: true,
  CONFIRMED: true,
  CANCELLED: true,
  NO_SHOW: true,
} satisfies Record<Exclude<DomainAppointmentStatus, ComputedOnlyStatus>, true>;

const COMPUTED_ONLY_STATUS: ComputedOnlyStatus = "COMPLETED";

// Énumérations recopiées sans exception, ajoutées au garde-fou par la passe « revue + QA » du ticket 038.
const DOMAIN_CANCELLED_BY = { CLIENT: true, PROFESSIONAL: true } satisfies Record<DomainCancelledBy, true>;

const DOMAIN_REMINDER_KINDS = {
  DAY_BEFORE: true,
  HOUR_BEFORE: true,
  CANCELLED_BY_PROFESSIONAL: true,
} satisfies Record<DomainReminderKind, true>;

const DOMAIN_REMINDER_STATUSES = {
  PLANNED: true,
  SENT: true,
  DELIVERED: true,
  READ: true,
  FAILED: true,
  SKIPPED: true,
} satisfies Record<DomainReminderStatus, true>;

const DOMAIN_USAGE_KINDS = {
  WA_UTILITY: true,
  WA_AUTH: true,
  VIDEO_PARTICIPANT_MINUTES: true,
} satisfies Record<DomainUsageKind, true>;

// Ticket 027-f : statut d'un message de code de connexion WhatsApp.
const DOMAIN_AUTH_CODE_MESSAGE_STATUSES = {
  SENT: true,
  DELIVERED: true,
  READ: true,
  FAILED: true,
} satisfies Record<DomainAuthCodeMessageStatus, true>;

function sortedKeys(values: object): string[] {
  return Object.keys(values).sort();
}

function sortedValues(prismaEnum: Record<string, string>): string[] {
  return Object.values(prismaEnum).sort();
}

const DOMAIN_SUBSCRIPTION_STATES = {
  NOT_OPEN: true,
  TRIAL: true,
  ACTIVE: true,
  GRACE: true,
  SUSPENDED_UNPAID: true,
  SUSPENDED_MANUALLY: true,
  DELETING: true,
} satisfies Record<DomainSubscriptionState, true>;

// Ticket 059-q : formules et genres du registre.
const DOMAIN_SUBSCRIPTION_PLANS = { WITHOUT_VIDEO: true, WITH_VIDEO: true } satisfies Record<
  DomainSubscriptionPlan,
  true
>;

const DOMAIN_SUBSCRIPTION_ENTRY_KINDS = {
  PAYMENT: true,
  EXTENSION: true,
  VIDEO_ACTIVATED: true,
} satisfies Record<DomainSubscriptionEntry["kind"], true>;

describe("types du domaine alignés sur les énumérations Prisma", () => {
  it("AppointmentMode : mêmes valeurs des deux côtés", () => {
    expectTypeOf<DomainAppointmentMode>().toEqualTypeOf<AppointmentMode>();
    expect(sortedKeys(DOMAIN_APPOINTMENT_MODES)).toEqual(sortedValues(AppointmentMode));
  });

  it("Locale : mêmes valeurs des deux côtés", () => {
    expectTypeOf<DomainLocale>().toEqualTypeOf<Locale>();
    expect(sortedKeys(DOMAIN_LOCALES)).toEqual(sortedValues(Locale));
  });

  it("AppointmentStatus : mêmes valeurs, plus COMPLETED côté domaine seulement", () => {
    expectTypeOf<Exclude<DomainAppointmentStatus, ComputedOnlyStatus>>().toEqualTypeOf<AppointmentStatus>();
    expectTypeOf<ComputedOnlyStatus>().toExtend<DomainAppointmentStatus>();
    expect(sortedKeys(DOMAIN_STORED_APPOINTMENT_STATUSES)).toEqual(sortedValues(AppointmentStatus));
    expect(sortedValues(AppointmentStatus)).not.toContain(COMPUTED_ONLY_STATUS);
  });

  it("CancelledBy : mêmes valeurs des deux côtés", () => {
    expectTypeOf<DomainCancelledBy>().toEqualTypeOf<CancelledBy>();
    expect(sortedKeys(DOMAIN_CANCELLED_BY)).toEqual(sortedValues(CancelledBy));
  });

  it("ReminderKind : mêmes valeurs des deux côtés", () => {
    expectTypeOf<DomainReminderKind>().toEqualTypeOf<ReminderKind>();
    expect(sortedKeys(DOMAIN_REMINDER_KINDS)).toEqual(sortedValues(ReminderKind));
  });

  it("ReminderStatus : mêmes valeurs des deux côtés", () => {
    expectTypeOf<DomainReminderStatus>().toEqualTypeOf<ReminderStatus>();
    expect(sortedKeys(DOMAIN_REMINDER_STATUSES)).toEqual(sortedValues(ReminderStatus));
  });

  it("UsageKind : mêmes valeurs des deux côtés", () => {
    expectTypeOf<DomainUsageKind>().toEqualTypeOf<UsageKind>();
    expect(sortedKeys(DOMAIN_USAGE_KINDS)).toEqual(sortedValues(UsageKind));
  });

  it("AuthCodeMessageStatus : mêmes valeurs des deux côtés", () => {
    expectTypeOf<DomainAuthCodeMessageStatus>().toEqualTypeOf<AuthCodeMessageStatus>();
    expect(sortedKeys(DOMAIN_AUTH_CODE_MESSAGE_STATUSES)).toEqual(sortedValues(AuthCodeMessageStatus));
  });

  it("SubscriptionState : mêmes valeurs des deux côtés", () => {
    expectTypeOf<DomainSubscriptionState>().toEqualTypeOf<SubscriptionState>();
    expect(sortedKeys(DOMAIN_SUBSCRIPTION_STATES)).toEqual(sortedValues(SubscriptionState));
  });

  it("SubscriptionPlan : mêmes valeurs des deux côtés", () => {
    expectTypeOf<DomainSubscriptionPlan>().toEqualTypeOf<SubscriptionPlan>();
    expect(sortedKeys(DOMAIN_SUBSCRIPTION_PLANS)).toEqual(sortedValues(SubscriptionPlan));
    expect([...SUBSCRIPTION_PLANS].sort()).toEqual(sortedValues(SubscriptionPlan));
  });

  it("SubscriptionEntryKind : mêmes valeurs des deux côtés", () => {
    expectTypeOf<DomainSubscriptionEntry["kind"]>().toEqualTypeOf<SubscriptionEntryKind>();
    expect(sortedKeys(DOMAIN_SUBSCRIPTION_ENTRY_KINDS)).toEqual(sortedValues(SubscriptionEntryKind));
  });

  it("les lignes lues par `loadSubscriptionFacts` entrent telles quelles dans le calcul (059-q, CA8)", () => {
    expectTypeOf<StoredSubscriptionFacts["entries"]>().toExtend<DomainSubscriptionFacts["entries"]>();
    const stored: StoredSubscriptionFacts = {
      createdAt: new Date("2027-01-05T12:00:00Z"),
      deletionRequestedAt: null,
      entries: [
        {
          id: "payment",
          number: 1,
          kind: "PAYMENT",
          plan: "WITHOUT_VIDEO",
          months: 1,
          receivedOn: Date.UTC(2027, 0, 20),
          recordedAt: new Date("2027-01-20T12:00:00Z"),
          voidedAt: null,
        },
        {
          id: "activation",
          number: 2,
          kind: "VIDEO_ACTIVATED",
          recordedAt: new Date("2027-02-15T12:00:00Z"),
          voidedAt: null,
        },
      ],
      openSuspension: null,
    };
    const status = getSubscriptionStatus(
      {
        profileCreatedAt: stored.createdAt,
        startsOn: Date.UTC(2026, 11, 1),
        entries: stored.entries,
        isManuallySuspended: stored.openSuspension !== null,
        isDeletionRequested: stored.deletionRequestedAt !== null,
      },
      new Date("2027-02-15T12:00:00Z"),
    );
    expect(status).toMatchObject({
      state: "ACTIVE",
      dueOn: Date.UTC(2027, 2, 4),
      plan: "WITH_VIDEO",
      isVideoIncluded: true,
    });
  });
});

// Ticket 059-b : listes fixées par l'ADR 010 (parties 1, 2 et 6). L'état, les formules
// et les genres du registre se comparent aussi aux types du domaine, ci-dessus.
describe("énumérations de l'abonnement (ADR 010)", () => {
  it.each<[string, Record<string, string>, string[]]>([
    ["SubscriptionEntryKind", SubscriptionEntryKind, ["PAYMENT", "EXTENSION", "VIDEO_ACTIVATED"]],
    ["SubscriptionPlan", SubscriptionPlan, ["WITHOUT_VIDEO", "WITH_VIDEO"]],
    ["PaymentMethod", PaymentMethod, ["CASH", "BANK_TRANSFER"]],
    ["Currency", Currency, ["MAD"]],
    [
      "AdminActionKind",
      AdminActionKind,
      [
        "ACCESS_GRANTED",
        "CODE_REFUSED",
        "SECOND_FACTOR_SET_UP",
        "PAYMENT_RECORDED",
        "EXTENSION_GRANTED",
        "VIDEO_ACTIVATED",
        "ENTRY_VOIDED",
        "SUSPENDED",
        "REACTIVATED",
      ],
    ],
    [
      "SubscriptionNoticeKind",
      SubscriptionNoticeKind,
      [
        "OPENED",
        "REMINDER_7",
        "REMINDER_1",
        "GRACE",
        "SUSPENDED_UNPAID",
        "SUSPENDED_MANUALLY",
        "PAYMENT_RECEIVED",
      ],
    ],
    ["SubscriptionNoticeStatus", SubscriptionNoticeStatus, ["PLANNED", "SENT", "FAILED"]],
  ])("%s : les valeurs de l'ADR, ni plus ni moins", (_name, prismaEnum, expected) => {
    expect(sortedValues(prismaEnum)).toEqual([...expected].sort());
  });
});
