import type { PublicProfessional } from "@rdv/db";
import { formatClientPhone } from "@rdv/domain";
import { type AppLocale, DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getSessionUser } from "../../../../auth/server";
import { CLIENT_HOME_PATH } from "../../../../auth/paths";
import {
  AppointmentSummaryLines,
  buildAppointmentSummaryTexts,
} from "../../../../booking/appointment-summary";
import { BookingDoneTitle } from "../../../../booking/booking-done-title";
import {
  BOOKING_COLUMN_CLASSES,
  BookingHeader,
  TEXT_MARKER,
  withElement,
} from "../../../../booking/booking-header";
import { readCurrentBookingReceipt } from "../../../../booking/booking-receipt";
import { ClientAccountOffer, ClientAccountStatus } from "../../../../booking/client-account-offer";
import { clientAccountStateOf } from "../../../../booking/client-account-state";
import { buttonClassName } from "../../../../components/ui/button";
import { ChatIcon, CheckIcon } from "../../../../components/ui/icons";
import { isClientAccountVisible, isStagingManageLinkEnabled } from "../../../../server/feature-flags";
import { getVisibleProfessionalOfSlug } from "../../../../server/request-professional";
import { openStagingManagePageAction, startClientAccountFromBookingAction } from "./actions";

type PageParams = Promise<{ slug: string }>;

/** Repère du numéro et signes collés derrière lui, dans la phrase des rappels. */
const PHONE_WITH_PUNCTUATION = new RegExp(`${TEXT_MARKER}\\S*`);

async function professionalOf(params: PageParams): Promise<PublicProfessional> {
  const professional = await getVisibleProfessionalOfSlug((await params).slug);
  if (!professional) notFound();
  return professional;
}

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  const professional = await professionalOf(params);
  const t = await getTranslations("booking.done");
  return { title: t("pageTitle", { name: professional.displayName }) };
}

/**
 * Écran C3 « Rendez-vous réservé » (ticket 015 ; maquette `c3-rendez-vous-reserve.md`, validée le 2026-12-15,
 * décision 40), dans le thème du professionnel. Seule confirmation du client : aucun message ne part à la réservation.
 *
 * Adresse `/{slug}/merci`, sans paramètre : la réservation est retrouvée par le témoin signé posé à la réservation
 * (réponse de l'architecte, question 2). Témoin absent, faux, expiré, d'un autre professionnel, ou rendez-vous
 * annulé → C1 sans message. Recharger la page relit la même chose et n'écrit rien. Rendue à chaque requête, avec
 * `Cache-Control: private, no-store` (rendu dynamique de Next.js) : le numéro n'est gardé dans aucun cache.
 *
 * Compte client (ticket 027-x ; maquette `c3-proposition-compte.md`), seulement avec `CLIENT_ACCOUNT_VISIBLE` : sans
 * session, un encadré facultatif « Créer mon compte » à contour ; client connecté, une ligne qui dit si ce rendez-vous
 * est dans son compte. « Terminé » reste le seul bouton plein. Interrupteur éteint : la session n'est même pas lue.
 */
export default async function BookingDonePage({ params }: { params: PageParams }) {
  const professional = await professionalOf(params);
  const { slug, displayName, profession, timeZone } = professional;
  const receipt = await readCurrentBookingReceipt(professional.id);
  if (!receipt) redirect(`/${slug}`);

  const requestLocale = await getLocale();
  const locale: AppLocale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
  const [t, tTime] = await Promise.all([getTranslations("booking"), getTranslations("time")]);
  const summary = buildAppointmentSummaryTexts({
    startsAt: receipt.startsAt,
    mode: receipt.mode,
    timeZone,
    locale,
    oneZone: (time) => tTime("oneZone", { time }),
    modeLabels: { VIDEO: t("chooseSlot.mode.video"), IN_PERSON: t("chooseSlot.mode.inPerson") },
  });
  const proName = <bdi>{displayName}</bdi>;
  const modeNote =
    receipt.mode === "VIDEO"
      ? t("done.modeVideo")
      : withElement(t("done.modeInPerson", { name: TEXT_MARKER }), TEXT_MARKER, proName);
  // Annonce tirée de l'état réel du rappel « la veille » enregistré (CA7 bis) : `SKIPPED` → une heure avant seulement.
  const remindersKey =
    receipt.dayBeforeReminderStatus === "PLANNED" ? "remindersInfo" : "remindersInfoHourOnly";
  const accountState = isClientAccountVisible()
    ? clientAccountStateOf(await getSessionUser(), receipt.phoneE164)
    : "NONE";
  const isOfferShown = accountState === "OFFER";
  const offerProps = {
    action: startClientAccountFromBookingAction.bind(null, slug),
    labels: {
      title: t("done.createAccountTitle"),
      hint: t("done.createAccountHint"),
      submit: t("done.createAccount"),
    },
  };
  // Numéro et ponctuation qui le suit d'un seul tenant (BUG-035, même règle que l'écran du code) : le numéro passe entier
  // à la ligne suivante et ne se coupe que s'il est plus large que la ligne ; le point ne part jamais seul.
  const remindersText = t(`done.${remindersKey}`, { phone: TEXT_MARKER });
  const phoneWithPunctuation = remindersText.match(PHONE_WITH_PUNCTUATION)?.[0] ?? TEXT_MARKER;
  const phone = (
    <span className="inline-block max-w-full">
      {withElement(
        phoneWithPunctuation,
        TEXT_MARKER,
        <bdi dir="ltr">{formatClientPhone(receipt.phoneE164)}</bdi>,
      )}
    </span>
  );

  return (
    <div className="flex flex-1 flex-col">
      <BookingHeader displayName={displayName} profession={profession} />
      <main className={isOfferShown ? `@container ${BOOKING_COLUMN_CLASSES}` : BOOKING_COLUMN_CLASSES}>
        <div
          className={`@container flex ${isOfferShown ? "" : "flex-1 "}flex-col gap-5 px-4 pt-6 pb-6 min-[56em]:px-6 min-[56em]:pt-10`}
        >
          <span
            aria-hidden="true"
            className="grid size-12 place-items-center rounded-full bg-success-bg text-success @max-[20em]:hidden"
          >
            <CheckIcon className="size-7! stroke-2" />
          </span>
          <BookingDoneTitle slug={slug}>{t("done.title")}</BookingDoneTitle>
          <section
            aria-label={t("done.summaryLabel")}
            className="@container flex flex-col gap-2.5 rounded-card border border-border bg-surface px-4.5 py-4 shadow-card"
          >
            <AppointmentSummaryLines texts={summary} modeNote={modeNote} />
          </section>
          <p className="flex items-start gap-2.5 rounded-xl bg-primary-soft px-4 py-3.5 text-message">
            <ChatIcon className="mt-[0.15em] text-primary-text @max-[20em]:hidden" />
            <span>{withElement(remindersText, phoneWithPunctuation, phone)}</span>
          </p>
          {accountState === "IN_ACCOUNT" ? (
            <ClientAccountStatus
              text={t("done.inAccount")}
              link={{ href: CLIENT_HOME_PATH, label: t("done.myAppointments") }}
            />
          ) : null}
          {accountState === "OTHER_NUMBER" ? <ClientAccountStatus text={t("done.otherNumber")} /> : null}
          {/* Recette seulement (ticket 044, décision 49) : lien secondaire vers C4, pour essayer la visio sans
              rappel WhatsApp. Un formulaire POST sans champ (marche sans JavaScript) : la page elle-même ne crée
              rien ; le lien `MANAGE` n'est créé qu'à l'appui, par l'action serveur. */}
          {isStagingManageLinkEnabled() && (
            <form action={openStagingManagePageAction.bind(null, slug)} className="flex flex-col gap-1">
              <button
                type="submit"
                aria-describedby="staging-manage-notice"
                className="-ms-1 inline-flex min-h-12 items-center self-start px-1 text-start font-semibold text-primary-text underline underline-offset-[3px] [overflow-wrap:anywhere] cursor-pointer"
              >
                {t("done.stagingManageLink")}
              </button>
              <p id="staging-manage-notice" className="text-small text-text-muted">
                {t("done.stagingNotice")}
              </p>
            </form>
          )}
        </div>
        {isOfferShown ? <ClientAccountOffer place="BEFORE_FINISH" {...offerProps} /> : null}
        {/* Une seule action : « Terminé » ramène à C1 du même professionnel (décision 40.4). Un simple lien : rien
            n'est envoyé. Barre du bas sur téléphone (à la suite du contenu), début de la ligne sur ordinateur. */}
        <div
          className={`border-t border-border bg-surface px-4 pt-3 pb-4 min-[56em]:border-0 min-[56em]:bg-transparent min-[56em]:px-6 min-[56em]:pt-0 ${isOfferShown ? "min-[56em]:pb-6" : "min-[56em]:pb-12"}`}
        >
          <a
            href={`/${slug}`}
            className={`${buttonClassName({ isBlock: true })} min-[56em]:inline-flex min-[56em]:w-auto min-[56em]:min-w-[12em]`}
          >
            {t("done.finish")}
          </a>
        </div>
        {isOfferShown ? <ClientAccountOffer place="AFTER_FINISH" {...offerProps} /> : null}
      </main>
    </div>
  );
}
