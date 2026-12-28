import { type DbClient, createDbClient, forProfessional } from "@rdv/db";
import {
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  testPaymentData,
  withoutSubscriptionTables,
} from "@rdv/db/testing";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { OPEN_VIDEO, draftFromSaved, runSlotsStep } from "./slots-flow";
import { createSlotsServices } from "./slots-services";

// Ticket 059-r, CA2, CA3, CA6 et CA7 : la formule relue à l'enregistrement de P3, dans une vraie base.
let databaseUrl: string;
let db: DbClient;

beforeAll(async () => {
  databaseUrl = await createMigratedTestDatabase();
  db = createDbClient(databaseUrl);
}, 60_000);

afterAll(async () => {
  await db?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

const OPEN = {
  SUBSCRIPTION_STARTS_ON: "2026-12-01",
  SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES: "100",
  SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES: "1000",
  SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES: "200",
  SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES: "2000",
  SUBSCRIPTION_INSTRUCTIONS_FR: "Consignes fictives",
  SUBSCRIPTION_INSTRUCTIONS_AR: "تعليمات وهمية",
};
/** Essai jusqu'au 4 février 2027, puis un mois sans visio. */
const LAST_VIDEO_DAY = new Date("2027-02-04T23:59:00Z");
const FIRST_DAY_WITHOUT_VIDEO = new Date("2027-02-05T00:00:00Z");

const MORNING_VIDEO = { weekday: 1, startLocal: "09:00", endLocal: "12:00", mode: "VIDEO" } as const;
const EVENING_IN_PERSON = { weekday: 1, startLocal: "18:00", endLocal: "20:00", mode: "IN_PERSON" } as const;

async function newProfessional(plan: "WITHOUT_VIDEO" | "WITH_VIDEO" = "WITHOUT_VIDEO") {
  const { id } = await createTestProfessional(db);
  await db.professional.update({ where: { id }, data: { createdAt: new Date("2027-01-05T12:00:00Z") } });
  await db.subscriptionEntry.create({
    data: {
      ...testPaymentData(id, { plan }),
      months: 1,
      receivedOn: new Date("2027-01-20"),
      recordedAt: new Date("2027-01-20T12:00:00Z"),
    },
  });
  await forProfessional(db, id).replaceWeeklySchedule({
    appointmentDurationMin: 60,
    availabilities: [MORNING_VIDEO, EVENING_IN_PERSON],
  });
  return id;
}

const servicesFor = (professionalId: string, now: Date, environment: Record<string, string> = OPEN) =>
  createSlotsServices({ db, professionalId, now, environment, log: () => {} });

/** Envoi de P3, à partir de la semaine enregistrée, changée par `edit`. */
async function save(
  professionalId: string,
  now: Date,
  edit: (draft: ReturnType<typeof draftFromSaved>) => void = () => {},
  environment: Record<string, string> = OPEN,
) {
  const services = servicesFor(professionalId, now, environment);
  const draft = draftFromSaved(await forProfessional(db, professionalId).listWeeklyAvailabilities(), 60);
  edit(draft);
  return runSlotsStep(draft, services, {
    access: await services.readVideoAccess(),
    shownVideo: OPEN_VIDEO,
  });
}

const savedWeek = async (professionalId: string) =>
  (await forProfessional(db, professionalId).listWeeklyAvailabilities()).map(
    ({ weekday, startLocal, endLocal, mode }) => ({ weekday, startLocal, endLocal, mode }),
  );

describe("P3, formule relue à l'enregistrement", () => {
  it("lendemain du dernier jour de visio : plages en visio gardées, nouvelle plage en visio refusée", async () => {
    const id = await newProfessional();
    const addVideo = (draft: ReturnType<typeof draftFromSaved>) =>
      draft.ranges.push({
        key: "n",
        weekday: 3,
        start: "09:00",
        end: "10:00",
        mode: "VIDEO",
        presetId: null,
      });
    expect(await save(id, FIRST_DAY_WITHOUT_VIDEO, addVideo)).toMatchObject({
      kind: "state",
      state: {
        refusedKeys: ["n"],
        video: { isClosed: true, hasClosedRanges: true, isMissingInPerson: false },
      },
    });
    expect(await savedWeek(id)).toEqual([MORNING_VIDEO, EVENING_IN_PERSON]);

    expect(await save(id, FIRST_DAY_WITHOUT_VIDEO)).toEqual({ kind: "saved" });
    expect(await savedWeek(id)).toEqual([MORNING_VIDEO, EVENING_IN_PERSON]);

    // La veille encore, la même plage est acceptée (CA4).
    expect(await save(id, LAST_VIDEO_DAY, addVideo)).toEqual({ kind: "saved" });
    expect(await savedWeek(id)).toHaveLength(3);
  });

  it("aucune plage sur place : dit par ce qui est enregistré", async () => {
    const id = await newProfessional();
    await db.weeklyAvailability.deleteMany({ where: { professionalId: id, mode: "IN_PERSON" } });
    expect((await servicesFor(id, FIRST_DAY_WITHOUT_VIDEO).readVideoAccess())?.video).toEqual({
      isClosed: true,
      hasClosedRanges: true,
      isMissingInPerson: true,
    });
  });

  it("formule avec visio, réglages incomplets : rien ne change (CA7)", async () => {
    const withVideo = await newProfessional("WITH_VIDEO");
    const without = await newProfessional();
    const incomplete = { ...OPEN, SUBSCRIPTION_INSTRUCTIONS_AR: "" };
    for (const services of [
      servicesFor(withVideo, FIRST_DAY_WITHOUT_VIDEO),
      servicesFor(without, FIRST_DAY_WITHOUT_VIDEO, incomplete),
      servicesFor(without, FIRST_DAY_WITHOUT_VIDEO, {}),
    ]) {
      expect(await services.readVideoAccess()).toEqual({ video: OPEN_VIDEO, saved: [] });
    }
  });

  it("les plages d'un autre professionnel ne permettent rien", async () => {
    const id = await newProfessional();
    await newProfessional();
    await db.weeklyAvailability.deleteMany({ where: { professionalId: id, mode: "VIDEO" } });
    const outcome = await save(id, FIRST_DAY_WITHOUT_VIDEO, (draft) =>
      draft.ranges.unshift({
        key: "n",
        weekday: 1,
        start: "09:00",
        end: "12:00",
        mode: "VIDEO",
        presetId: null,
      }),
    );
    expect(outcome).toMatchObject({ kind: "state", state: { refusedKeys: ["n"] } });
  });

  it("abonnement illisible : rien n'est enregistré", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const id = await newProfessional();
    await withoutSubscriptionTables(db, async () => {
      expect(await save(id, FIRST_DAY_WITHOUT_VIDEO)).toMatchObject({
        kind: "state",
        state: { isSaveFailed: true },
      });
    });
    expect(await savedWeek(id)).toEqual([MORNING_VIDEO, EVENING_IN_PERSON]);
    log.mockRestore();
  });
});
