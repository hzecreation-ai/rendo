import { formatClockTime, initialsOf } from "@rdv/domain";
import { DEFAULT_LOCALE, formatWeekdayShort, isLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { PRO_SETTINGS_PATH } from "../../../../../../auth/paths";
import {
  PROFESSIONAL_THEMES,
  type ProfessionalTheme,
  THEME_MESSAGE_KEYS,
  shownThemeOf,
} from "../../../../../../pro-theme/theme-flow";
import { requireReadyPro } from "../../../../../../server/pro-guard";
import { ProMenuFrame } from "../../menu-frame";
import type { ClientPagePreviewContent } from "./client-page-preview";
import { type ThemePickerLabels, ThemePicker } from "./theme-picker";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proTheme");
  return { title: t("pageTitle") };
}

/** Jours et heures d'exemple des aperçus (une page réduite, pas les vrais créneaux) : mardi 22 sélectionné. */
const SAMPLE_DAYS = [
  { weekday: 1, dayOfMonth: 21 },
  { weekday: 2, dayOfMonth: 22 },
  { weekday: 3, dayOfMonth: 23 },
  { weekday: 4, dayOfMonth: 24 },
] as const;
const SAMPLE_TIMES_MIN = [9 * 60 + 45, 10 * 60 + 30, 11 * 60 + 15, 14 * 60 + 45, 15 * 60 + 30, 16 * 60 + 15];

function recordOf(build: (theme: ProfessionalTheme) => string): Record<ProfessionalTheme, string> {
  return Object.fromEntries(PROFESSIONAL_THEMES.map((theme) => [theme, build(theme)])) as Record<
    ProfessionalTheme,
    string
  >;
}

/**
 * Écran P10 « Thème » (ticket 032-z ; maquette `p10-theme.md`, validée le 2026-12-18, décision 50) : le
 * professionnel choisit l'allure de son espace et de la page de ses clients parmi trois thèmes. Ouvert par la
 * ligne « Thème » des Réglages ; seul endroit du produit où les thèmes apparaissent (décision 21).
 *
 * Écran secondaire des Réglages (comme P11) : sur téléphone, barre du haut avec « Retour aux réglages » et sans
 * menu du bas ; sur ordinateur, le lien « Réglages » au-dessus du titre. Les aperçus montrent la page C1 avec le
 * nom, le métier et les initiales du professionnel, dans la langue de l'interface.
 */
export default async function ProThemePage() {
  const { professional } = await requireReadyPro();
  const [t, tBooking, tCommon, tSettings, requestLocale] = await Promise.all([
    getTranslations("proTheme"),
    getTranslations("booking.chooseSlot"),
    getTranslations("common"),
    getTranslations("proSettings"),
    getLocale(),
  ]);
  const locale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
  const nameOf = (theme: ProfessionalTheme) => t(`name.${THEME_MESSAGE_KEYS[theme]}`);

  const labels: ThemePickerLabels = {
    title: t("title"),
    intro: t("intro"),
    back: tSettings("back"),
    legend: t("legend"),
    current: t("current"),
    names: recordOf(nameOf),
    descriptions: recordOf((theme) => t(`description.${THEME_MESSAGE_KEYS[theme]}`)),
    previewTitle: t("preview.title"),
    previewNote: t("preview.note"),
    previewAlts: recordOf((theme) => t("preview.alt", { name: nameOf(theme) })),
    apply: t("apply"),
    applyHelp: t("applyHelp"),
    applying: t("applying"),
    applied: recordOf((theme) => t("applied", { name: nameOf(theme) })),
    alreadyCurrent: t("alreadyCurrent"),
    error: t("error"),
    offline: tCommon("offline"),
  };

  const preview: ClientPagePreviewContent = {
    initials: initialsOf(professional.displayName),
    displayName: professional.displayName,
    profession: professional.profession,
    title: tBooking("title"),
    days: SAMPLE_DAYS.map(({ weekday, dayOfMonth }) => ({
      shortName: formatWeekdayShort({ year: 2026, month: 12, dayOfMonth, weekday }, locale),
      dayOfMonth,
    })),
    times: SAMPLE_TIMES_MIN.map((minutes) => formatClockTime(minutes, locale)),
  };

  return (
    <ProMenuFrame
      current="settings"
      secondary={{ backHref: PRO_SETTINGS_PATH, backLabel: tSettings("backLabel"), title: t("title") }}
    >
      <ThemePicker
        labels={labels}
        currentTheme={shownThemeOf(professional.theme)}
        preview={preview}
        backHref={PRO_SETTINGS_PATH}
      />
    </ProMenuFrame>
  );
}
