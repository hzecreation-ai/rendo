import { DEFAULT_LOCALE, buildProPushText, buildTestPushText, isLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { PRO_SETTINGS_PATH } from "../../../../../../auth/paths";
import { requireReadyPro } from "../../../../../../server/pro-guard";
import { readPushPublicKey } from "../../../../../../server/push/push-setup";
import { ProMenuFrame } from "../../menu-frame";
import { type NotificationsLabels, NotificationsPanel } from "./notifications-panel";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proSettings.notifications");
  return { title: t("pageTitle") };
}

/**
 * Exemple dessiné sur l'écran (maquette, planche 2a) : un rendez-vous fictif du mardi 22 décembre à 14 h 30, avec
 * un nom d'exemple écrit dans l'alphabet de la langue de l'écran (comme les aperçus de P10).
 */
const SAMPLE_DATE = { year: 2026, month: 12, dayOfMonth: 22, weekday: 2 } as const;
const SAMPLE = {
  fr: { clientName: "Karim Benali", time: "14\u00A0h\u00A030" },
  ar: { clientName: "كريم بنعلي", time: "14:30" },
} as const;

/**
 * Écran « Notifications » des Réglages (ticket 024 ; maquette `notifications.md`, validée le 2026-12-19,
 * décision 52) : `/pro/reglages/notifications`. Écran secondaire des Réglages (comme P10, P11) : sur téléphone,
 * barre du haut avec « Retour aux réglages » et sans menu du bas ; sur ordinateur, le lien « Réglages » au-dessus
 * du titre.
 *
 * Sans clés de notification sur le serveur (`VAPID_*`), l'écran n'existe pas (page introuvable) et sa ligne n'est
 * pas dans les Réglages : le reste du site marche comme avant. La clé publique est donnée ici, lue à la requête
 * (avis de l'architecte, partie 3.1), jamais figée à la fabrication.
 */
export default async function ProNotificationsPage() {
  await requireReadyPro();
  const publicKey = readPushPublicKey();
  if (!publicKey) notFound();

  const [t, tSettings, tCommon, tManifest, requestLocale] = await Promise.all([
    getTranslations("proSettings.notifications"),
    getTranslations("proSettings"),
    getTranslations("common"),
    getTranslations("manifest"),
    getLocale(),
  ]);
  const locale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
  const example = buildProPushText(locale, "BOOKED", { ...SAMPLE[locale], date: SAMPLE_DATE });
  const test = buildTestPushText(locale);

  const labels: NotificationsLabels = {
    title: t("title"),
    back: tSettings("back"),
    intro: t("intro"),
    example: t("example"),
    exampleAlt: t("exampleAlt"),
    exampleNote: t("exampleNote"),
    appName: tManifest("name"),
    exampleTitle: example.title,
    exampleBody: example.body,
    perDevice: t("perDevice.default"),
    perDeviceDesktop: t("perDevice.desktop"),
    enable: t("enable"),
    waiting: t("waiting"),
    waitingHelp: t("waitingHelp"),
    enabled: t("enabled"),
    enabledText: t("enabledText"),
    testSent: t("testSent"),
    testMissing: t("testMissing"),
    disable: t("disable"),
    disabledDone: t("disabledDone"),
    denied: t("denied.text"),
    deniedHowTitle: t("denied.howTitle"),
    deniedSteps: {
      app: [t("denied.app.1"), t("denied.app.2"), t("denied.app.3")],
      chrome: [t("denied.chrome.1"), t("denied.chrome.2"), t("denied.chrome.3")],
      desktop: [t("denied.desktop.1"), t("denied.desktop.2"), t("denied.desktop.3")],
      iphone: [t("denied.iphone.1"), t("denied.iphone.2"), t("denied.iphone.3")],
    },
    deniedAfter: t("denied.after"),
    iphoneTitle: t("iphone.title"),
    iphoneSteps: [t("iphone.1"), t("iphone.2"), t("iphone.3")],
    iphoneUpdate: t("iphone.update"),
    unsupported: t("unsupported.text"),
    unsupportedHow: t("unsupported.how"),
    error: t("error"),
    offline: tCommon("offline"),
    testTitle: test.title,
    testBody: test.body,
    lang: locale,
  };

  return (
    <ProMenuFrame
      current="settings"
      secondary={{ backHref: PRO_SETTINGS_PATH, backLabel: tSettings("backLabel"), title: t("title") }}
    >
      <NotificationsPanel labels={labels} publicKey={publicKey} backHref={PRO_SETTINGS_PATH} />
    </ProMenuFrame>
  );
}
