import { getDb, type PublicProfessional } from "@rdv/db";
import {
  buildSlotPicker,
  initialsOf,
  isMoroccoTimeZone,
  parseBookingErrorParam,
  parseDateParam,
} from "@rdv/domain";
import { type AppLocale, DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { cache, type ReactNode } from "react";
import { CLIENT_HOME_PATH } from "../../../auth/paths";
import { BookingClosed } from "../../../booking/booking-closed";
import { bookingDayPath } from "../../../booking/booking-paths";
import { DaySlots } from "../../../booking/day-slots";
import { type FreeSlots, loadFreeSlots } from "../../../booking/free-slots-loader";
import { ReturnAlert } from "../../../booking/return-alert";
import { SlotPicker } from "../../../booking/slot-picker";
import { buildSlotPickerView, SPOKEN_SEPARATOR } from "../../../booking/slot-picker-view";
import { Button } from "../../../components/ui/button";
import { ClockIcon } from "../../../components/ui/icons";
import { LanguageSwitcher } from "../../../components/ui/language-switcher";
import { Message } from "../../../components/ui/message";
import { professionalOpenGraph } from "../../../link-preview/preview-metadata";
import { privacyPathOf } from "../../../privacy/privacy-links";
import { siteOrigin } from "../../../seo/site";
import { isClientAccountVisible } from "../../../server/feature-flags";
import { getVisibleProfessionalOfSlug } from "../../../server/request-professional";
import { readSubscriptionConfig } from "../../../server/subscription-config";

type PageParams = Promise<{ slug: string }>;
type PageSearchParams = Promise<Record<string, string | string[] | undefined>>;

async function professionalOf(params: PageParams): Promise<PublicProfessional> {
  const professional = await getVisibleProfessionalOfSlug((await params).slug);
  // Lien inconnu ou suppression en cours : « introuvable », titre de l'onglet compris (`generateMetadata` est
  // calculé à part de la mise en page). Relu sans nouvelle requête.
  if (!professional) notFound();
  return professional;
}

/**
 * Titre de l'onglet (langue du visiteur) et aperçu du lien collé dans WhatsApp ou Instagram (ticket 017, CA1 :
 * langue du professionnel). Les robots des messageries reçoivent ces balises dans le `<head>` (liste
 * `htmlLimitedBots` par défaut de Next.js, vérifiée par le test e2e `apercu-du-lien.spec.ts`).
 */
export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  const professional = await professionalOf(params);
  const [t, { freeSlots }] = await Promise.all([getTranslations("booking"), readFreeSlots(professional)]);
  return {
    title: t(freeSlots?.isBookingClosed ? "closed.pageTitle" : "chooseSlot.pageTitle", {
      name: professional.displayName,
    }),
    openGraph: professionalOpenGraph(professional, siteOrigin(process.env)),
  };
}

/**
 * Créneaux libres à l'heure `now`, ou `null` s'ils n'ont pas pu être lus (état « n'ont pas pu s'afficher », CA5). Une
 * seule lecture par requête, partagée par le titre de l'onglet et la page : le professionnel est le même objet.
 */
const readFreeSlots = cache(
  async (professional: PublicProfessional): Promise<{ now: Date; freeSlots: FreeSlots | null }> => {
    const now = new Date();
    try {
      const opening = readSubscriptionConfig(process.env, now);
      return { now, freeSlots: await loadFreeSlots(getDb(), professional, opening, now) };
    } catch (error) {
      console.error("Écran C1 : créneaux illisibles", { name: (error as Error | null)?.name });
      return { now, freeSlots: null };
    }
  },
);

/**
 * Écran C1 « Choisir un créneau » (ticket 014 ; maquette `c1-choisir-un-creneau.md`, validée le 2026-12-15,
 * décision 40) : la page du lien du professionnel, dans son thème (mise en page `[slug]`).
 *
 * Rendue en entier par le serveur, heures comprises : jours et heures sont des liens, la page marche sans
 * JavaScript (CA7). Jours et heures à l'heure du professionnel, donc du Maroc (décision 25), sans jamais lire le
 * fuseau du navigateur (CA2, CA3). Une seule action : choisir une heure, qui mène à C2 en un appui (décision 40.1).
 *
 * Adresse : `/{slug}`, `?jour=AAAA-MM-JJ` pour un autre jour, `&erreur=creneau-pris|creneau-indisponible` au
 * retour de C2 (CA5 bis). Sur ordinateur, deux colonnes : le professionnel dans une carte, les jours et les heures.
 *
 * Réservations fermées (ticket 059-i) : `BookingClosed` à la place du titre, des jours et des heures. L'aperçu du lien
 * ne change pas.
 */
export default async function BookingLinkPage({
  params,
  searchParams,
}: {
  params: PageParams;
  searchParams: PageSearchParams;
}) {
  const professional = await professionalOf(params);
  const query = await searchParams;
  const requestedDate = parseDateParam(query.jour);
  const returnError = parseBookingErrorParam(query.erreur);
  const requestLocale = await getLocale();
  const locale: AppLocale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
  const [t, tCommon, { now, freeSlots }] = await Promise.all([
    getTranslations("booking"),
    getTranslations("common"),
    readFreeSlots(professional),
  ]);
  const { slug, displayName, profession, timeZone } = professional;
  const timeZoneNote = isMoroccoTimeZone(timeZone) ? t("chooseSlot.timeZoneNote") : null;

  const isBookingClosed = freeSlots?.isBookingClosed ?? false;
  const view = freeSlots
    ? buildSlotPickerView({
        picker: buildSlotPicker({ freeSlots: freeSlots.slots, timeZone, now, requestedDate }),
        slug,
        timeZone,
        locale,
        texts: {
          period: {
            MORNING: t("chooseSlot.period.morning"),
            AFTERNOON: t("chooseSlot.period.afternoon"),
            EVENING: t("chooseSlot.period.evening"),
          },
          mode: { VIDEO: t("chooseSlot.mode.video"), IN_PERSON: t("chooseSlot.mode.inPerson") },
          dayUnavailable: t("chooseSlot.dayUnavailable"),
          dayAnnounce: (day, count) => t("chooseSlot.dayAnnounce", { day, count }),
        },
      })
    : null;
  // Le lien de langue revient sur le même jour ; le message d'erreur, lui, n'est pas répété.
  const returnPath = view && requestedDate ? bookingDayPath(slug, view.selectedDay.isoDate) : `/${slug}`;

  let content: ReactNode;
  if (isBookingClosed) {
    content = <BookingClosed displayName={displayName} isReturn={returnError !== null} path={returnPath} />;
  } else if (!freeSlots) {
    // Créneaux illisibles : « Réessayer » (bouton plein) devient la seule action ; un formulaire qui recharge la page.
    content = (
      <>
        <Message variant="error">{t("chooseSlot.loadFailed")}</Message>
        <form method="get" action={`/${slug}`}>
          <Button type="submit" isBlock>
            {tCommon("retry")}
          </Button>
        </form>
      </>
    );
  } else if (!view) {
    // Aucune heure libre sur 30 jours, ou aucune plage : ni bande ni heure, aucun contact inventé (CA5).
    // Au retour de C2 (dernière heure prise) : cet encadré est le seul message ; il reçoit le focus et est annoncé
    // (recette PO du 16/12/2026, R2).
    const noSlotText = <p>{t("chooseSlot.noSlot", { name: displayName })}</p>;
    content = returnError ? (
      <ReturnAlert variant="info">{noSlotText}</ReturnAlert>
    ) : (
      <Message variant="info">{noSlotText}</Message>
    );
  } else {
    content = (
      <SlotPicker
        days={view.days}
        selectedIsoDate={view.selectedDay.isoDate}
        timeZoneNote={timeZoneNote}
        labels={{
          daysLabel: t("chooseSlot.daysLabel"),
          previousDays: t("chooseSlot.previousDays"),
          nextDays: t("chooseSlot.nextDays"),
          loading: tCommon("loading"),
          offline: tCommon("offline"),
        }}
      >
        <DaySlots
          title={view.selectedDay.title}
          timeZoneNote={timeZoneNote}
          periods={view.periods}
          spokenSeparator={SPOKEN_SEPARATOR[locale]}
        />
      </SlotPicker>
    );
  }

  const footerLinkClasses = "inline-flex min-h-12 items-center underline underline-offset-3";
  const privacyLink = (
    <a href={privacyPathOf(locale)} className={footerLinkClasses}>
      {tCommon("privacy")}
    </a>
  );

  return (
    <div className="relative flex flex-1 flex-col min-[56em]:before:absolute min-[56em]:before:inset-x-0 min-[56em]:before:top-0 min-[56em]:before:h-14 min-[56em]:before:border-b min-[56em]:before:border-border min-[56em]:before:bg-surface">
      <div className="flex flex-1 flex-col min-[56em]:mx-auto min-[56em]:grid min-[56em]:w-full min-[56em]:max-w-[65rem] min-[56em]:grid-cols-[18.75rem_minmax(0,1fr)] min-[56em]:items-start min-[56em]:gap-10 min-[56em]:px-10 min-[56em]:pt-24 min-[56em]:pb-12">
        {/* Le professionnel : bande du haut sur téléphone, carte au début de la ligne sur ordinateur. La pastille
            disparaît quand l'en-tête fait moins de 20 em (police très grande) ; le lien de langue passe alors à la
            ligne plutôt que de serrer le nom et le métier. */}
        <header className="@container flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-surface px-4 py-3 min-[56em]:flex-col min-[56em]:items-start min-[56em]:rounded-card min-[56em]:border min-[56em]:p-5 min-[56em]:shadow-card min-[56em]:[container-type:normal]">
          <span
            aria-hidden="true"
            dir="auto"
            className="grid size-[2.75em] shrink-0 place-items-center rounded-avatar bg-avatar-bg font-semibold text-avatar-text @max-[19.5em]:hidden min-[56em]:size-[4.5em] min-[56em]:text-[1.25em]"
          >
            {initialsOf(displayName)}
          </span>
          <div className="min-w-0 grow basis-[10em] min-[56em]:basis-auto">
            {/* BUG-008 : le paragraphe suit le sens de la page (alignement au début de la page, près de la pastille) ;
                le `<bdi>` garde l'ordre des lettres d'un nom écrit dans l'autre sens (BUG-003). */}
            <p className="text-[1.0625em] leading-snug font-semibold [overflow-wrap:anywhere] min-[56em]:font-heading min-[56em]:text-title">
              <bdi dir="auto">{displayName}</bdi>
            </p>
            {profession ? (
              <p className="text-small leading-snug text-text-muted [overflow-wrap:anywhere] min-[56em]:text-body">
                <bdi dir="auto">{profession}</bdi>
              </p>
            ) : null}
          </div>
          <div className="shrink-0 min-[56em]:absolute min-[56em]:end-10 min-[56em]:top-1">
            <LanguageSwitcher returnTo={returnPath} />
          </div>
        </header>

        <main className="flex min-w-0 flex-1 flex-col gap-5 px-4 pt-5 pb-6 min-[56em]:gap-6 min-[56em]:p-0">
          {returnError && view ? (
            <ReturnAlert>
              {t(returnError === "SLOT_TAKEN" ? "error.slotTaken" : "error.slotUnavailable")}
            </ReturnAlert>
          ) : null}
          {isBookingClosed ? null : (
            <div className="flex flex-col gap-1">
              <h1 className="font-heading text-title leading-tight font-semibold">{t("chooseSlot.title")}</h1>
              <p className="inline-flex items-center gap-1.5 text-message text-text-muted">
                <ClockIcon />
                {t("chooseSlot.duration", { minutes: professional.appointmentDurationMin })}
              </p>
            </div>
          )}
          {content}
        </main>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-x-4 border-t border-border px-4 pb-2 text-small text-text-muted min-[56em]:mx-auto min-[56em]:w-full min-[56em]:max-w-[65rem] min-[56em]:px-10 min-[56em]:pb-4">
        {/* Signature sans lien (décision du PO du 2026-12-15) ; « Confidentialité » : lien du ticket 037 (CA3). */}
        <span className="py-3">{t("footer.poweredBy")}</span>
        {/* « Mes rendez-vous », à côté (ticket 027-x, CA7) : seulement avec le compte client visible. */}
        {isClientAccountVisible() ? (
          <span className="flex flex-wrap gap-x-4">
            <a href={CLIENT_HOME_PATH} className={footerLinkClasses}>
              {t("footer.myAppointments")}
            </a>
            {privacyLink}
          </span>
        ) : (
          privacyLink
        )}
      </footer>
    </div>
  );
}
