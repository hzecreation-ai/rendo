import { formatClientPhone } from "@rdv/domain";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { WhatsAppCodeLabels } from "../../../../../../auth-code/whatsapp-code-form";
import { PRO_SETTINGS_PATH, PRO_WHATSAPP_LOGIN_PATH } from "../../../../../../auth/paths";
import { BackIcon } from "../../../../../../components/ui/icons";
import { ProgressLink } from "../../../../../../navigation/progress-link";
import { isProWhatsAppLoginVisible } from "../../../../../../server/feature-flags";
import { requireReadyPro } from "../../../../../../server/pro-guard";
import { proLoginPhoneOf } from "../../../../../../server/pro-login-phone";
import { ProMenuFrame } from "../../menu-frame";
import { changeProPhoneAction, changeProPhoneDeliveryAction } from "./actions";
import { WhatsAppLoginPanel } from "./whatsapp-login-panel";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Paramètre `?changer` : deuxième temps ouvert par le serveur (sans JavaScript). */
const CHANGE_PARAM = "changer";

/** Repère remplacé par le numéro dans la phrase « Nous avons envoyé un code … au {phone}. ». */
const PHONE_MARKER = "\u0000phone\u0000";

const TITLE_CLASSES =
  "font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere] " +
  "@min-[56em]/frame:text-title-lg";

export async function generateMetadata(): Promise<Metadata> {
  if (!isProWhatsAppLoginVisible()) return {};
  const t = await getTranslations("proSettings.whatsAppLogin");
  return { title: t("pageTitle") };
}

/**
 * Sous-écran « Connexion par WhatsApp » des Réglages (ticket 040-c ; maquette `p9-connexion-whatsapp.md`, validée le
 * 2026-12-19, décision 54) : `/pro/reglages/whatsapp`. Le professionnel voit son numéro de connexion en entier et en
 * change, avec un code reçu sur le nouveau numéro (`changeProPhoneAction`). Thème du professionnel ; écran secondaire
 * des Réglages (barre « Retour aux réglages » sur téléphone, lien « Réglages » au-dessus du titre sur ordinateur).
 *
 * Interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` éteint : page introuvable (CA1).
 */
export default async function ProWhatsAppLoginPage({ searchParams }: { searchParams: SearchParams }) {
  if (!isProWhatsAppLoginVisible()) notFound();
  const { account } = await requireReadyPro();
  const current = proLoginPhoneOf(account);
  const [query, t, tSettings, tAccount, tCode, tProfile, tCommon] = await Promise.all([
    searchParams,
    getTranslations("proSettings.whatsAppLogin"),
    getTranslations("proSettings"),
    getTranslations("proAccount"),
    getTranslations("authCode"),
    getTranslations("proProfile"),
    getTranslations("common"),
  ]);
  const [sentToBefore = "", sentToAfter = ""] = tCode("sentToPhone", { phone: PHONE_MARKER }).split(
    PHONE_MARKER,
  );

  const formLabels: WhatsAppCodeLabels = {
    phoneLabel: t("newLabel"),
    phoneHint: t("newHint"),
    send: tCode("sendWhatsApp"),
    sending: tCode("sending"),
    codeTitle: t("codeTitle"),
    sentToBefore,
    sentToAfter,
    codeHint: tCode("hintWhatsApp"),
    codeLabel: tCode("label"),
    submit: tCode("submit"),
    signingIn: tCode("checking"),
    resend: tCode("resend"),
    resent: tCode("resent"),
    changePhone: tCode("changePhone"),
    offline: tCommon("offline"),
    errors: {
      emptyPhone: tProfile("error.phoneRequired"),
      invalidPhone: tProfile("error.invalidPhone"),
      notMoroccanMobile: tProfile("error.notMoroccanMobile"),
      samePhone: t("error.samePhone"),
      phoneTaken: tCode("error.phoneTaken"),
      emptyCode: tCode("error.emptyCode"),
      wrongCode: tCode("error.wrongCode"),
      expiredCode: tCode("error.expiredCode"),
      tooManyAttempts: tCode("error.tooManyAttempts"),
      tooManyRequests: tCode("error.tooManyRequests"),
      sendFailed: tCode("error.sendFailed"),
      noWhatsApp: tCode("error.noWhatsAppNoAlt"),
      codesPaused: tCode("error.codesPaused"),
      generic: tCommon("error.generic"),
      deletionInProgress: tAccount("deletionInProgress"),
    },
  };

  return (
    <ProMenuFrame
      current="settings"
      secondary={{ backHref: PRO_SETTINGS_PATH, backLabel: tSettings("backLabel"), title: t("title") }}
    >
      <main className="mx-auto flex w-full max-w-[40rem] flex-1 flex-col gap-6 px-[min(1rem,16px)] pt-4 pb-8 [overflow-wrap:anywhere] @min-[56em]/frame:mx-0 @min-[56em]/frame:max-w-[36rem] @min-[56em]/frame:px-10 @min-[56em]/frame:pt-8 @min-[56em]/frame:pb-10">
        <div className="flex flex-col gap-2">
          <ProgressLink
            href={PRO_SETTINGS_PATH}
            className="hidden min-h-12 items-center gap-1.5 self-start px-1 font-semibold text-primary-text underline underline-offset-[3px] @min-[56em]/frame:inline-flex"
          >
            <BackIcon className="rtl:-scale-x-100" />
            {tSettings("back")}
          </ProgressLink>
          <h1 className={TITLE_CLASSES}>{t("title")}</h1>
        </div>
        <WhatsAppLoginPanel
          labels={{
            intro: t("intro"),
            current: t("current"),
            change: t("change"),
            keep: t("keep"),
            unverified: tAccount("login.unverified"),
          }}
          formLabels={formLabels}
          currentPhone={current.phoneE164 ? formatClientPhone(current.phoneE164) : null}
          isProven={current.isProven}
          initialChanging={query[CHANGE_PARAM] !== undefined}
          changeHref={`${PRO_WHATSAPP_LOGIN_PATH}?${CHANGE_PARAM}`}
          keepHref={PRO_WHATSAPP_LOGIN_PATH}
          action={changeProPhoneAction}
          checkDelivery={changeProPhoneDeliveryAction}
        />
      </main>
    </ProMenuFrame>
  );
}
