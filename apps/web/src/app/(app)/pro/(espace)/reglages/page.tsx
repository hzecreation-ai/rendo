import { forProfessional, getDb } from "@rdv/db";
import { formatClientPhone } from "@rdv/domain";
import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import {
  PRO_ACCOUNT_PATH,
  PRO_LINK_FROM_SETTINGS_PATH,
  PRO_NOTIFICATIONS_PATH,
  PRO_SETTINGS_SLOTS_PATH,
  PRO_SUBSCRIPTION_PATH,
  PRO_THEME_PATH,
  PRO_WHATSAPP_LOGIN_PATH,
} from "../../../../../auth/paths";
import {
  CalendarCheckIcon,
  ChatIcon,
  ClockIcon,
  LinkIcon,
  LogoutIcon,
  PaletteIcon,
  PersonIcon,
  ShieldIcon,
} from "../../../../../components/ui/icons";
import { privacyPathFromSettings } from "../../../../../privacy/privacy-links";
import { bookingLinkOf, displayedLinkOf } from "../../../../../pro-link/booking-link";
import { isPlanWithoutVideo } from "../../../../../pro-slots/slots-services";
import { THEME_MESSAGE_KEYS, shownThemeOf } from "../../../../../pro-theme/theme-flow";
import {
  LANGUAGE_CHANGED_PARAM,
  type QueryValue,
  SAVED_PARAM,
  isLanguageJustChanged,
  otherLocaleOf,
  settingsNoticeOf,
} from "../../../../../pro-settings/settings-flow";
import { getSubscriptionStatusKey } from "../../../../../pro-subscription/subscription-view";
import { siteOrigin } from "../../../../../seo/site";
import { isProWhatsAppLoginVisible } from "../../../../../server/feature-flags";
import { requireReadyPro } from "../../../../../server/pro-guard";
import { proLoginPhoneOf } from "../../../../../server/pro-login-phone";
import { readShownSubscription } from "../../../../../server/pro-subscription";
import { readPushPublicKey } from "../../../../../server/push/push-setup";
import { SignOutForm } from "../sign-out-form";
import { ProMenuFrame } from "../menu-frame";
import { SettingsSavedNotice, SettingsTitle } from "./focus-on-arrival";
import { LanguageSwitch } from "./language-switch";
import { NotificationsRow } from "./notifications-row";
import {
  SETTINGS_ROW_CLASSES,
  SETTINGS_ROW_ICON_CLASSES,
  SettingsGroup,
  SettingsList,
  SettingsRow,
  SettingsRowText,
} from "./settings-row";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proSettings");
  return { title: t("pageTitle") };
}

/** Marques d'isolement (LRI … PDI) : une adresse e-mail reste de gauche à droite dans une phrase arabe. */
const LEFT_TO_RIGHT_ISOLATE = "\u2066";
const POP_DIRECTIONAL_ISOLATE = "\u2069";

type SearchParams = Promise<Record<string, QueryValue>>;

/**
 * Valeur de la ligne « Votre compte » (ticket 034) : « {nom} · {métier} », ou le nom seul si le métier est vide.
 * Chaque partie garde son sens d'écriture (un nom arabe dans la page française).
 */
function AccountValue({ name, profession }: { name: string; profession: string }) {
  return (
    <>
      <bdi dir="auto">{name}</bdi>
      {profession === "" ? null : (
        <>
          {" · "}
          <bdi dir="auto">{profession}</bdi>
        </>
      )}
    </>
  );
}

/**
 * Écran P9 « Réglages » (ticket 020 ; maquette `p9-reglages.md`, validée le 2026-12-18, décision 50) : une liste
 * en deux groupes, puis « Se déconnecter » à part. Pas de bouton plein : l'action de l'écran est d'ouvrir une
 * ligne (règle 3).
 * - « Votre activité » : Votre compte (P11, ticket 034), Vos créneaux (P3 sous les Réglages), Votre lien (P4, avec
 *   la barre de retour), Thème (P10, ticket 032-z ; valeur : nom du thème actuel), Votre abonnement
 *   (P12, ticket 059-j ; valeur : l'état ; absente tant que l'abonnement n'est pas ouvert et le compte non suspendu).
 * - « Préférences » : la langue, changée d'un appui (CA4) ; puis Notifications (024 ; absente si le serveur n'a
 *   pas de clés de notification), Connexion par WhatsApp (040-c), Confidentialité (037).
 * - « Se déconnecter » : sans confirmation, retour à P1 (CA5 ; décision du PO du 2026-12-18).
 */
export default async function ProSettingsPage({ searchParams }: { searchParams: SearchParams }) {
  const { user, account, professional } = await requireReadyPro();
  const [query, subscription, slug, t, tCommon, tSlots, tAccount, tTheme, tSubscription, requestLocale] =
    await Promise.all([
      searchParams,
      readShownSubscription(professional.id, new Date()),
      // Montrer le lien le fige (ticket 060).
      forProfessional(getDb(), professional.id).freezeSlug(),
      getTranslations("proSettings"),
      getTranslations("common"),
      getTranslations("proSlots"),
      getTranslations("proAccount"),
      getTranslations("proTheme"),
      getTranslations("proSubscription"),
      getLocale(),
    ]);
  const locale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
  const otherLocale = otherLocaleOf(locale);
  const notice = settingsNoticeOf(query[SAVED_PARAM]);
  const link = displayedLinkOf(bookingLinkOf(siteOrigin(process.env), slug));
  // Ticket 040-c : ligne « Connexion par WhatsApp », seulement avec l'interrupteur allumé.
  const loginPhone = isProWhatsAppLoginVisible() ? proLoginPhoneOf(account) : null;
  // Lecture impossible : la ligne reste, sans l'état ; la page dit ce qui se passe.
  const subscriptionStatus =
    subscription.kind === "SHOWN" ? getSubscriptionStatusKey(subscription.status) : null;

  return (
    <ProMenuFrame current="settings">
      <main className="@container/settings mx-auto flex w-full max-w-[40rem] flex-1 flex-col gap-6 px-4 pt-4 pb-6 @min-[56em]/frame:mx-0 @min-[56em]/frame:px-10 @min-[56em]/frame:pt-8 @min-[56em]/frame:pb-10">
        {/* Remonté à chaque langue : le titre reprend le focus après le changement. */}
        <SettingsTitle key={locale} shouldFocus={isLanguageJustChanged(query[LANGUAGE_CHANGED_PARAM])}>
          {t("title")}
        </SettingsTitle>

        {notice === "slotsSaved" ? (
          <SettingsSavedNotice>
            {tSlots("saved")} {tSlots("existingUnchanged")}
          </SettingsSavedNotice>
        ) : null}
        {notice === "accountSaved" ? <SettingsSavedNotice>{tAccount("saved")}</SettingsSavedNotice> : null}
        {notice === "phoneChanged" ? (
          <SettingsSavedNotice>{t("whatsAppLogin.changed")}</SettingsSavedNotice>
        ) : null}

        <SettingsGroup id="settings-activity" title={t("group.activity")}>
          <li>
            <SettingsRow
              href={PRO_ACCOUNT_PATH}
              Icon={PersonIcon}
              label={t("account.label")}
              value={<AccountValue name={professional.displayName} profession={professional.profession} />}
            />
          </li>
          <li>
            <SettingsRow
              href={PRO_SETTINGS_SLOTS_PATH}
              Icon={ClockIcon}
              label={t("slots.label")}
              value={t(isPlanWithoutVideo(subscription) ? "slots.hintInPerson" : "slots.hint")}
            />
          </li>
          <li>
            <SettingsRow
              href={PRO_LINK_FROM_SETTINGS_PATH}
              Icon={LinkIcon}
              label={t("link.label")}
              value={<bdi dir="ltr">{link}</bdi>}
            />
          </li>
          <li>
            <SettingsRow
              href={PRO_THEME_PATH}
              Icon={PaletteIcon}
              label={t("theme.label")}
              value={tTheme(`name.${THEME_MESSAGE_KEYS[shownThemeOf(professional.theme)]}`)}
            />
          </li>
          {subscription.kind === "HIDDEN" ? null : (
            <li>
              <SettingsRow
                href={PRO_SUBSCRIPTION_PATH}
                Icon={CalendarCheckIcon}
                label={t("subscription.label")}
                value={subscriptionStatus ? tSubscription(`status.${subscriptionStatus}`) : undefined}
              />
            </li>
          )}
        </SettingsGroup>

        <SettingsGroup id="settings-preferences" title={t("group.preferences")}>
          <li>
            <LanguageSwitch
              currentLocale={locale}
              otherLocale={otherLocale}
              labels={{
                label: tCommon("language.label"),
                currentName: tCommon(`language.${locale}`),
                hint: t("language.hint"),
                otherName: tCommon(`language.${otherLocale}`),
                switchLabel: t("language.switchLabel"),
                offline: tCommon("offline"),
                error: t("language.error"),
              }}
            />
          </li>
          {readPushPublicKey() ? (
            <li>
              {/* Ticket 024 : état des notifications sur cet appareil, calculé par le navigateur. */}
              <NotificationsRow
                href={PRO_NOTIFICATIONS_PATH}
                label={t("notifications.title")}
                states={{
                  on: t("notifications.state.on"),
                  off: t("notifications.state.off"),
                  blocked: t("notifications.state.blocked"),
                  unavailable: t("notifications.state.unavailable"),
                }}
              />
            </li>
          ) : null}
          {loginPhone ? (
            <li>
              {/* Ticket 040-c : numéro en entier (S-071), de gauche à droite même en arabe. */}
              <SettingsRow
                href={PRO_WHATSAPP_LOGIN_PATH}
                Icon={ChatIcon}
                label={t("whatsAppLogin.title")}
                value={
                  loginPhone.phoneE164 ? (
                    <bdi dir="ltr" className="tabular-nums">
                      {formatClientPhone(loginPhone.phoneE164)}
                    </bdi>
                  ) : undefined
                }
              />
            </li>
          ) : null}
          <li>
            {/* Ticket 037 (CA3) : la page commune, dans la langue du professionnel, avec « Retour aux réglages ». */}
            <SettingsRow
              href={privacyPathFromSettings(locale)}
              Icon={ShieldIcon}
              label={t("privacy.label")}
              value={t("privacy.hint")}
            />
          </li>
        </SettingsGroup>

        <SettingsList>
          <li>
            <SignOutForm>
              <button type="submit" className={`${SETTINGS_ROW_CLASSES} cursor-pointer`}>
                <LogoutIcon className={`rtl:-scale-x-100 ${SETTINGS_ROW_ICON_CLASSES}`} />
                <SettingsRowText
                  label={t("logout.label")}
                  value={t("logout.hint", {
                    email: `${LEFT_TO_RIGHT_ISOLATE}${user.email}${POP_DIRECTIONAL_ISOLATE}`,
                  })}
                />
              </button>
            </SignOutForm>
          </li>
        </SettingsList>
      </main>
    </ProMenuFrame>
  );
}
