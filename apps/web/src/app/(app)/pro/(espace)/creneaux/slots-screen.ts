import { getDb, forProfessional } from "@rdv/db";
import {
  APPOINTMENT_DURATION_CHOICES_MIN,
  SLOT_PRESET_IDS,
  WEEKDAY_KEYS,
  formatTimeRange,
  getVideoEndsOn,
  presetTimes,
} from "@rdv/domain";
import { DEFAULT_LOCALE, type AppLocale, isLocale } from "@rdv/i18n";
import { getLocale, getTranslations } from "next-intl/server";
import { TEMPLATE_MARKERS } from "../../../../../pro-slots/label-template";
import { type SlotsFormState, draftFromSaved } from "../../../../../pro-slots/slots-flow";
import { slotsVideoOf } from "../../../../../pro-slots/slots-services";
import { readShownSubscription } from "../../../../../server/pro-subscription";
import { formatSubscriptionDate } from "../../../../../subscription/subscription-date";
import type { SlotsLabels } from "./slots-form";

/** Ce que l'écran P3 lit avant de s'afficher : ses textes, la langue et la semaine déjà enregistrée. */
export interface SlotsScreen {
  labels: SlotsLabels;
  initialState: SlotsFormState;
  locale: AppLocale;
}

/**
 * Textes et état de départ de l'écran P3 (ticket 010), partagés par ses deux adresses : la mise en route
 * (`/pro/creneaux`) et les Réglages (`/pro/reglages/creneaux`, ticket 020).
 */
export async function loadSlotsScreen(professional: {
  id: string;
  appointmentDurationMin: number;
}): Promise<SlotsScreen> {
  const [t, tCommon, requestLocale, saved, subscription] = await Promise.all([
    getTranslations("proSlots"),
    getTranslations("common"),
    getLocale(),
    forProfessional(getDb(), professional.id).listWeeklyAvailabilities(),
    readShownSubscription(professional.id, new Date()),
  ]);
  const locale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
  const { day, n, hours } = TEMPLATE_MARKERS;

  // Fin de la visio déjà connue (ticket 059-r, CA4).
  const videoEndsOn = subscription.kind === "SHOWN" ? getVideoEndsOn(subscription.status) : null;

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
    weekHelpInPerson: t("week.helpInPerson"),
    videoEnds:
      videoEndsOn === null
        ? null
        : t("video.endsOn", { videoEnd: formatSubscriptionDate(videoEndsOn, locale) }),
    videoClosed: t("video.closed"),
    noInPerson: t("video.noInPerson"),
    closedTag: t("video.closedTag"),
    toInPerson: t("video.toInPerson"),
    toInPersonLabel: t("video.toInPersonLabel", { day, hours }),
    videoRefused: t("error.videoClosed"),
    videoRefusedRange: t("error.videoRange"),
    videoRefusedLink: t("error.videoRangeLink", { day, hours }),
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
    refusedKeys: [],
    video: slotsVideoOf(subscription, saved),
  };

  return { labels, initialState, locale };
}
