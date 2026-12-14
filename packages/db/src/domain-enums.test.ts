import type {
  AppointmentMode as DomainAppointmentMode,
  AppointmentStatus as DomainAppointmentStatus,
  Locale as DomainLocale,
} from "@rdv/domain";
import { describe, expect, expectTypeOf, it } from "vitest";
import { AppointmentMode, AppointmentStatus, Locale } from "./index";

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

function sortedKeys(values: object): string[] {
  return Object.keys(values).sort();
}

function sortedValues(prismaEnum: Record<string, string>): string[] {
  return Object.values(prismaEnum).sort();
}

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
});
