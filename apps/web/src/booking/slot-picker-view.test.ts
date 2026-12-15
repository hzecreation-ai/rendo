import { buildSlotPicker, type FreeSlot } from "@rdv/domain";
import { describe, expect, it } from "vitest";
import { buildSlotPickerView, type SlotPickerTexts } from "./slot-picker-view";

const HOUR_MS = 60 * 60 * 1000;
const slot = (iso: string, mode: FreeSlot["mode"] = "VIDEO"): FreeSlot => ({
  startsAt: new Date(iso),
  endsAt: new Date(new Date(iso).getTime() + HOUR_MS),
  mode,
});

const TEXTS: SlotPickerTexts = {
  period: { MORNING: "Matin", AFTERNOON: "Après-midi", EVENING: "Soir" },
  mode: { VIDEO: "Visio", IN_PERSON: "Sur place" },
  dayUnavailable: "aucun créneau libre",
  dayAnnounce: (day, count) => `${day} : ${count}`,
};

// Mardi 15 décembre 2026, 14 h au Maroc.
const NOW = new Date("2026-12-15T14:00:00Z");
const picker = buildSlotPicker({
  freeSlots: [slot("2026-12-16T09:00:00Z"), slot("2026-12-16T14:30:00Z", "IN_PERSON")],
  timeZone: "Africa/Casablanca",
  now: NOW,
});

describe("vue de C1 (ticket 014)", () => {
  it("français : jours, noms lus, mois, heures « 9 h 00 » et liens vers C2", () => {
    const view = buildSlotPickerView({
      picker,
      slug: "nadia-tazi",
      timeZone: "Africa/Casablanca",
      locale: "fr",
      texts: TEXTS,
    })!;
    expect(view.days[0]).toMatchObject({
      isoDate: "2026-12-15",
      href: null,
      isSelected: false,
      shortName: "mar.",
      dayOfMonth: "15",
      spokenName: "mardi 15 décembre, aucun créneau libre",
    });
    expect(view.selectedDay).toMatchObject({
      isoDate: "2026-12-16",
      href: "/nadia-tazi?jour=2026-12-16",
      isSelected: true,
      spokenName: "mercredi 16 décembre",
      title: "Mercredi 16 décembre",
      monthYear: "Décembre 2026",
      announcement: "Mercredi 16 décembre : 2",
    });
    expect(view.periods).toEqual([
      {
        period: "MORNING",
        label: "Matin",
        slots: [
          {
            href: "/nadia-tazi/reserver?creneau=2026-12-16T09:00Z",
            time: "9\u00a0h\u00a000",
            mode: "VIDEO",
            modeLabel: "Visio",
            spokenName: "9\u00a0h\u00a000, Visio",
          },
        ],
      },
      {
        period: "AFTERNOON",
        label: "Après-midi",
        slots: [
          {
            href: "/nadia-tazi/reserver?creneau=2026-12-16T14:30Z",
            time: "14\u00a0h\u00a030",
            mode: "IN_PERSON",
            modeLabel: "Sur place",
            spokenName: "14\u00a0h\u00a030, Sur place",
          },
        ],
      },
    ]);
  });

  it("arabe : « 09:00 », noms de jours et de mois du Maroc, virgule arabe dans le nom lu", () => {
    const view = buildSlotPickerView({
      picker,
      slug: "nadia-tazi",
      timeZone: "Africa/Casablanca",
      locale: "ar",
      texts: { ...TEXTS, dayUnavailable: "لا يوجد موعد متاح" },
    })!;
    expect(view.days[0]?.spokenName).toBe("الثلاثاء 15 دجنبر، لا يوجد موعد متاح");
    expect(view.selectedDay.monthYear).toBe("دجنبر 2026");
    expect(view.periods[0]?.slots[0]?.time).toBe("09:00");
    expect(view.periods[0]?.slots[0]?.spokenName).toBe("09:00، Visio");
  });

  it("aucune heure libre : pas de vue (l'écran affiche « aucun créneau »)", () => {
    const empty = buildSlotPicker({ freeSlots: [], timeZone: "Africa/Casablanca", now: NOW });
    expect(
      buildSlotPickerView({
        picker: empty,
        slug: "x",
        timeZone: "Africa/Casablanca",
        locale: "fr",
        texts: TEXTS,
      }),
    ).toBeNull();
  });
});
