import { forProfessional, getDb } from "@rdv/db";
import { type AppointmentMode, isBookingOpen, isBookingPageClosed } from "@rdv/domain";
import type { AppLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { ProgressLink } from "../../../../../navigation/progress-link";
import { unstable_rethrow } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PRO_LINK_PATH, PRO_SETTINGS_PATH, PRO_SLOTS_PATH } from "../../../../../auth/paths";
import { Button } from "../../../../../components/ui/button";
import { BackIcon, PauseIcon } from "../../../../../components/ui/icons";
import { Message } from "../../../../../components/ui/message";
import { bookingLinkOf } from "../../../../../pro-link/booking-link";
import {
  FROM_PARAM,
  FROM_SETTINGS_VALUE,
  type QueryValue,
  isFromSettings,
} from "../../../../../pro-settings/settings-flow";
import { siteOrigin } from "../../../../../seo/site";
import { requireReadyPro } from "../../../../../server/pro-guard";
import { type ShownSubscription, readShownSubscription } from "../../../../../server/pro-subscription";
import { ProMenuFrame } from "../menu-frame";
import { LinkShare } from "./link-share";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proLink");
  return { title: `${t("title")} · Rendo` };
}

const TITLE_CLASSES =
  "font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere] " +
  "min-[56em]:text-title-lg";

/** Lien « Réglages » au-dessus du titre, sur ordinateur, quand P4 est ouvert depuis les Réglages (ticket 020). */
const SETTINGS_BACK_CLASSES =
  "hidden min-h-12 items-center gap-1.5 self-start px-1 font-semibold text-primary-text underline " +
  "underline-offset-[3px] @min-[56em]/frame:inline-flex";

const TEXT_LINK_CLASSES =
  "inline-flex min-h-12 items-center gap-1.5 px-1 font-semibold text-primary-text underline underline-offset-[3px]";

type LinkNotice = "bookingsClosed" | "noSlots";

/**
 * Un seul avertissement sur l'écran, le premier qui s'applique (ticket 059-j, CA5 ; PO, 2026-12-28) : réservations
 * arrêtées, puis aucune plage, puis plages en visio seulement alors que la visio est fermée. Sans plage, le
 * professionnel sait quoi faire : les indiquer.
 */
function getLinkNotice(
  subscription: ShownSubscription,
  slots: readonly { mode: AppointmentMode }[],
): LinkNotice | null {
  const status = subscription.kind === "SHOWN" ? subscription.status : null;
  if (status && !isBookingOpen(status.state)) return "bookingsClosed";
  if (slots.length === 0) return "noSlots";
  return status && isBookingPageClosed(status, slots) ? "bookingsClosed" : null;
}

/**
 * Ce que l'écran lit dans la base : le lien du professionnel, l'avertissement à montrer et la langue de son
 * compte (`Professional.locale`), celle du message prérempli (ticket 045). Montrer le lien le fige (ticket 060) ; s'il ne
 * peut pas être figé, il n'est pas montré.
 */
async function readLinkScreen(): Promise<{
  slug: string;
  notice: LinkNotice | null;
  accountLocale: AppLocale;
} | null> {
  try {
    const { professional } = await requireReadyPro();
    const scope = forProfessional(getDb(), professional.id);
    const [slug, slots, subscription] = await Promise.all([
      scope.freezeSlug(),
      scope.listWeeklyAvailabilities(),
      readShownSubscription(professional.id, new Date()),
    ]);
    return {
      slug,
      notice: getLinkNotice(subscription, slots),
      accountLocale: professional.locale,
    };
  } catch (error) {
    // Redirections de la garde (P1, P2) : laissées à Next.js. Le reste : état « n'a pas pu s'afficher ».
    unstable_rethrow(error);
    console.error("Écran P4 : lecture du lien impossible", { name: (error as Error | null)?.name });
    return null;
  }
}

/**
 * Écran P4 « Votre lien » (ticket 011 ; maquette `p4-votre-lien.md`) : le lien de réservation, « Partager sur
 * WhatsApp » (action principale) et « Copier le lien ». Une seule version, dans le cadre de l'espace, ouverte
 * depuis l'agenda et le menu (ticket 011-b, décision 38 : le lien n'est plus une étape de la mise en route). Un ancien
 * favori `?depuis=creneaux` montre la même page. Ouvert depuis les Réglages (`?depuis=reglages`, ticket 020, CA3 ;
 * maquette P9, planche 3a) : écran secondaire, avec la flèche « Retour aux réglages » sur téléphone (sans menu du
 * bas) et le lien « Réglages » au-dessus du titre sur ordinateur. Le lien est construit à partir
 * de l'adresse du site lue dans l'environnement (ticket 011, CA3). Aucune mention de fuseau. L'écran suit la langue
 * de l'interface ; le message prérempli (WhatsApp, message préparé, « Partager autrement ») suit la langue du
 * compte, comme l'aperçu du lien (ticket 045).
 */
export default async function ProLinkPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, QueryValue>>;
}) {
  const [screen, t, tCommon, tSettings, query] = await Promise.all([
    readLinkScreen(),
    getTranslations("proLink"),
    getTranslations("common"),
    getTranslations("proSettings"),
    searchParams,
  ]);
  const isFromSettingsScreen = isFromSettings(query[FROM_PARAM]);
  // Adresse publique du site (variable d'environnement, jamais en dur) suivie du lien du professionnel.
  const link = screen ? bookingLinkOf(siteOrigin(process.env), screen.slug) : "";
  // Message prérempli dans la langue du compte, quelle que soit celle de l'interface (ticket 045, CA1).
  const shareMessage = screen
    ? (await getTranslations({ locale: screen.accountLocale, namespace: "proLink" }))("shareMessage", {
        link,
      })
    : "";

  const top = (
    <div className="flex flex-col gap-2">
      {isFromSettingsScreen ? (
        <a href={PRO_SETTINGS_PATH} className={SETTINGS_BACK_CLASSES}>
          <BackIcon className="rtl:-scale-x-100" />
          {tSettings("back")}
        </a>
      ) : null}
      <h1 className={TITLE_CLASSES}>{t("title")}</h1>
      {screen?.notice === "bookingsClosed" ? (
        // Le partage reste possible : le lien ne change pas et remarchera (maquette P12, partie 7).
        <div className="my-2">
          <Message variant="warning" Icon={PauseIcon}>
            {t("bookingsClosed")}
          </Message>
        </div>
      ) : null}
      {screen ? <p className="text-text-muted">{t("intro")}</p> : null}
    </div>
  );

  const content = screen ? (
    <LinkShare
      labels={{
        linkLabel: t("linkLabel"),
        shareWhatsApp: t("shareWhatsApp"),
        shareWhatsAppHint: t("shareWhatsAppHint"),
        copy: t("copy"),
        copied: t("copied"),
        copyFailed: t("copyFailed"),
        preparedMessage: t("preparedMessage"),
        shareOther: t("shareOther"),
        offline: tCommon("offline"),
      }}
      link={link}
      shareMessage={shareMessage}
      shareMessageLocale={screen.accountLocale}
      top={top}
      notice={
        screen.notice !== "noSlots" ? null : (
          <Message variant="info">
            <p>{t("noSlots")}</p>
            <ProgressLink href={PRO_SLOTS_PATH} className={`${TEXT_LINK_CLASSES} -ms-1`}>
              {t("addSlots")}
            </ProgressLink>
          </Message>
        )
      }
      bottom={<p className="text-message text-text-muted">{t("tip")}</p>}
    />
  ) : (
    // Le lien n'a pas pu être lu : « Réessayer » devient l'action principale, sans bouton de partage. Un simple
    // formulaire qui recharge l'écran : il marche aussi sans JavaScript.
    <main className="flex w-full flex-1 flex-col gap-5 px-4 pt-4 pb-6 min-[56em]:mx-auto min-[56em]:max-w-[40rem] min-[56em]:px-10 min-[56em]:pt-10">
      {top}
      <Message variant="error">{t("loadFailed")}</Message>
      <form method="get" action={PRO_LINK_PATH}>
        {isFromSettingsScreen ? <input type="hidden" name={FROM_PARAM} value={FROM_SETTINGS_VALUE} /> : null}
        <Button type="submit">{tCommon("retry")}</Button>
      </form>
    </main>
  );

  return isFromSettingsScreen ? (
    <ProMenuFrame
      current="settings"
      secondary={{ backHref: PRO_SETTINGS_PATH, backLabel: tSettings("backLabel"), title: t("title") }}
    >
      {content}
    </ProMenuFrame>
  ) : (
    <ProMenuFrame current="link">{content}</ProMenuFrame>
  );
}
