import { getDb, forProfessional } from "@rdv/db";
import {
  APPOINTMENT_DURATION_CHOICES_MIN,
  SLOT_PRESET_IDS,
  WEEKDAY_KEYS,
  formatTimeRange,
  presetTimes,
} from "@rdv/domain";
import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { PRO_PROFILE_FROM_SLOTS_PATH } from "../../../../../auth/paths";
import { TEMPLATE_MARKERS } from "../../../../../pro-slots/label-template";
import { type SlotsFormState, draftFromSaved } from "../../../../../pro-slots/slots-flow";
import { requireReadyPro } from "../../../../../server/pro-guard";
import { SETUP_STEP_COUNT, SetupHeader } from "../setup-header";
import { type SlotsLabels, SlotsForm } from "./slots-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proSlots");
  return { title: `${t("title")} · Rendo` };
}

/**
 * Écran P3 « Vos créneaux » (ticket 010 ; maquette `p3-vos-creneaux.md`) : durée d'un rendez-vous, propositions
 * prêtes à cocher, semaine du lundi au dimanche avec, pour chaque plage, visio ou sur place. Deuxième étape de la
 * mise en route ; « Enregistrer » ouvre P4. Les plages déjà enregistrées (retour depuis P4) sont reprises, avec les
 * cases des propositions qu'elles contiennent. Aucune mention de fuseau (décisions 25 et 26).
 */
export default async function ProSlotsPage() {
  const { professional } = await requireReadyPro();
  const [t, tSetup, tCommon, tSpace, tProduct, requestLocale, saved] = await Promise.all([
    getTranslations("proSlots"),
    getTranslations("proSetup"),
    getTranslations("common"),
    getTranslations("proSpace"),
    getTranslations("product"),
    getLocale(),
    forProfessional(getDb(), professional.id).listWeeklyAvailabilities(),
  ]);
  const locale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
  const { day, n, hours } = TEMPLATE_MARKERS;

  const presetDetail = (presetId: (typeof SLOT_PRESET_IDS)[number]) => {
    const [first, second] = presetTimes(presetId).map((time) => formatTimeRange(time, locale));
    return presetId === "weekdayDaytime"
      ? t("preset.weekdayDaytime.detail", { first: first ?? "", second: second ?? "" })
      : t(`preset.${presetId}.detail`, { range: first ?? "" });
  };

  const labels: SlotsLabels = {
    title: t("title"),
    intro: t("intro"),
    durationLabel: t("duration.label"),
    durationOptions: Object.fromEntries(
      APPOINTMENT_DURATION_CHOICES_MIN.map((minutes) => [minutes, t("duration.option", { n: minutes })]),
    ),
    presetLegend: t("preset.legend"),
    presets: Object.fromEntries(
      SLOT_PRESET_IDS.map((presetId) => [
        presetId,
        { label: t(`preset.${presetId}.label`), detail: presetDetail(presetId) },
      ]),
    ) as SlotsLabels["presets"],
    presetKept: t("preset.kept"),
    weekTitle: t("week.title"),
    weekHelp: t("week.help"),
    days: WEEKDAY_KEYS.map((key) => tCommon(`day.${key}`)),
    rangeTo: t("range.to"),
    rangeStart: t("range.start", { day, n }),
    rangeEnd: t("range.end", { day, n }),
    modeLegend: t("range.modeLegend", { day, hours }),
    rangeRemove: t("range.remove", { day, hours }),
    rangeRemoved: t("range.removed"),
    dayAdd: t("day.add"),
    dayEmpty: t("day.empty"),
    modeVideo: t("mode.video"),
    modeInPerson: t("mode.inPerson"),
    allModesLabel: t("allModes.label"),
    allModesVideo: t("allModes.video"),
    allModesInPerson: t("allModes.inPerson"),
    allModesDoneVideo: t("allModes.doneVideo"),
    allModesDoneInPerson: t("allModes.doneInPerson"),
    back: t("back"),
    save: t("save"),
    saving: tCommon("saving"),
    offline: tCommon("offline"),
    existingUnchanged: t("existingUnchanged"),
    summaryTitle: t("error.summaryTitle"),
    noRange: t("error.noRange"),
    errors: {
      timeRequired: t("error.timeRequired"),
      quarterHour: t("error.quarterHour"),
      endBeforeStart: t("error.endBeforeStart"),
      overlap: t("error.overlap", { hours }),
    },
    summaryErrors: {
      timeRequired: t("error.summary.timeRequired", { day }),
      quarterHour: t("error.summary.quarterHour", { day }),
      endBeforeStart: t("error.summary.endBeforeStart", { day }),
      overlap: t("error.summary.overlap", { day }),
    },
    tooShort: t("warning.tooShort", { n }),
    saveFailed: t("error.saveFailed"),
  };

  const initialState: SlotsFormState = {
    draft: draftFromSaved(saved, professional.appointmentDurationMin),
    issues: [],
    isEmpty: false,
    isSaveFailed: false,
  };

  return (
    <>
      <SetupHeader
        current={2}
        stepLabel={tSetup("step", { current: 2, total: SETUP_STEP_COUNT, name: tSetup("stepName.slots") })}
        signOutLabel={tSpace("signOut")}
        productName={tProduct("name")}
        locale={locale}
      />
      <SlotsForm
        labels={labels}
        initialState={initialState}
        locale={locale}
        context="setup"
        backHref={PRO_PROFILE_FROM_SLOTS_PATH}
      />
    </>
  );
}
