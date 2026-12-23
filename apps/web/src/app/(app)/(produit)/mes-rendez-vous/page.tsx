import { type ClientAccountAppointment, type ClientAccountSummary, forClientAccount, getDb } from "@rdv/db";
import {
  CLIENT_HISTORY_PAGE_SIZE,
  capitalizeFirst,
  formatClientDay,
  formatClientPhone,
  formatTimeOfDay,
  getCalendarDay,
  initialsOf,
  readShownCount,
} from "@rdv/domain";
import type { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import {
  CLIENT_ADD_PHONE_PATH,
  CLIENT_ADDED_PARAM,
  CLIENT_ADDED_PHONE_VALUE,
  CLIENT_APPOINTMENTS_SHOWN_PARAM,
  clientAccountAppointmentPath,
  clientAppointmentsHref,
} from "../../../../client-account/client-account-paths";
import { AddEmailAccountRow, EmailAddedBanner } from "../../../../client-account/add-email-c7-parts";
import { buildClientAppointmentRow } from "../../../../client-account/client-appointments-view";
import { ArrivalMessage } from "../../../../client-appointment/arrival-message";
import { DeleteClientAccountSection } from "../../../../client-account-deletion/delete-client-account-section";
import {
  AppointmentStatusBadge,
  TAG_BASE_CLASSES,
} from "../../../../client-appointment/appointment-status-tag";
import { ProductLogo } from "../../../../components/product-logo";
import { buttonClassName } from "../../../../components/ui/button";
import {
  CalendarIcon,
  ChatIcon,
  LogoutIcon,
  MailIcon,
  NextIcon,
  PinIcon,
  VideoIcon,
} from "../../../../components/ui/icons";
import { LanguageSwitcher } from "../../../../components/ui/language-switcher";
import { Message } from "../../../../components/ui/message";
import { ProgressLink } from "../../../../navigation/progress-link";
import { FocusAddedRow, OfflineNotice } from "../../../../pro-clients/list-helpers";
import { LANDING_PATHS } from "../../../../seo/site";
import { requireClientAccountUser } from "../../../../server/client-account-guard";
import { requestLocale } from "../../../../server/agenda/agenda-request-context";
import { isClientAccountVisible, isVideoVisible } from "../../../../server/feature-flags";
import { clientSignOutAction } from "./actions";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata(): Promise<Metadata> {
  if (!isClientAccountVisible()) return {};
  const t = await getTranslations("clientAppointments");
  return { title: t("pageTitle"), robots: { index: false, follow: false } };
}

type Screen =
  | {
      kind: "loaded";
      upcoming: ClientAccountAppointment[];
      past: ClientAccountAppointment[];
      hasMorePast: boolean;
      account: ClientAccountSummary;
    }
  | { kind: "failed" };

/** Lecture de l'écran : tous les « À venir », `shown` « Passés » (une ligne de plus pour savoir s'il en reste). */
async function readScreen(userId: string, now: Date, shown: number): Promise<Screen> {
  try {
    const scope = forClientAccount(getDb(), userId);
    const [upcoming, pastAndOne, account] = await Promise.all([
      scope.listUpcomingAppointments(now),
      scope.listPastAppointments(now, shown + 1),
      scope.getAccountSummary(),
    ]);
    return {
      kind: "loaded",
      upcoming,
      past: pastAndOne.slice(0, shown),
      hasMorePast: pastAndOne.length > shown,
      account,
    };
  } catch (error) {
    unstable_rethrow(error);
    console.error("Écran C7 : lecture des rendez-vous impossible", { name: (error as Error | null)?.name });
    return { kind: "failed" };
  }
}

/** Séparateur entre nom et métier, jour et heure (ponctuation, pas un texte à traduire). */
const DOT_SEPARATOR = " · ";
const PAST_LIST_ID = "c7-past";

const COLUMN_CLASSES =
  "mx-auto flex w-full max-w-[46em] min-w-0 flex-1 flex-col gap-5 px-[min(1rem,16px)] pt-5 pb-8 [overflow-wrap:anywhere] " +
  "min-[56em]:px-6 min-[56em]:pt-8 min-[56em]:pb-12";
const GROUP_TITLE_CLASSES = "px-1 text-[0.9375rem] font-semibold text-text-muted";
const CARD_CLASSES = "overflow-hidden rounded-card border border-border bg-surface shadow-card";
/*
 * Une ligne = un lien (action principale de l'écran). Téléphone : pastille | texte (nom · métier, jour · heure, mode et
 * statut) | chevron. Au-delà de 40 em (ordinateur) : mode et statut dans une colonne à droite, alignés d'une ligne à
 * l'autre. Sous 20 em (police à 200 %) : une colonne, sans pastille, chevron ni icônes de début.
 */
const ROW_CLASSES =
  "grid min-h-18 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-0.5 px-4 py-3.5 text-text " +
  "no-underline hover:bg-primary-soft " +
  "@min-[40em]/c7:grid-cols-[auto_minmax(0,1fr)_13em_auto] @min-[40em]/c7:px-5 @min-[40em]/c7:py-4 " +
  "@max-[20em]/c7:grid-cols-[minmax(0,1fr)]";
const NARROW_HIDDEN = "@max-[20em]/c7:hidden";

/**
 * Écran C7 « Mes rendez-vous » (ticket 027-b ; maquette `c7-mes-rendez-vous.md`, version 2 validée le 2026-12-19,
 * décision 54) : le client connecté voit ses rendez-vous chez tous ses professionnels. Identité du produit (mise en
 * page `(produit)`, ADR 007). Caché tant que `CLIENT_ACCOUNT_VISIBLE` est éteint (« introuvable ») ; sans session :
 * C6, puis retour ici.
 *
 * Seuls les rendez-vous des fiches reliées au compte **et** portant son numéro prouvé (`forClientAccount`, 027-a).
 * « À venir » d'abord (tous, le plus proche en haut ; un annulé y reste jusqu'à son heure de fin, S-069), puis
 * « Passés » (le plus récent en haut, 20 par 20 comme l'historique de P8, `?n=`). « Heures du Maroc (GMT) » une seule
 * fois sous le titre (décision 25). Chaque ligne ouvre C4 dans le thème de son professionnel (`/mes-rendez-vous/{id}`).
 *
 * En bas, « Votre compte » (secondaire) : numéro WhatsApp, adresse e-mail, « Se déconnecter ». Places prévues pour les
 * tickets suivants : « Ajouter mon adresse e-mail » (027-e, dans la liste du compte) et « Supprimer mon compte » (027-c,
 * sous la liste).
 *
 * Ticket 027-d : un compte sans numéro prouvé (entré par e-mail) ne voit aucune liste, mais la carte « Ajoutez votre
 * numéro WhatsApp » et une seule action pleine, vers `/mes-rendez-vous/ajouter-numero`. Au retour (`?fait=numero`),
 * message vert qui reçoit le focus (« Voici vos rendez-vous », ou « Aucun rendez-vous n'est encore lié… »).
 * « Votre compte » reste sous la carte, avec « Supprimer mon compte » en action secondaire (027-c ; absent pour un
 * compte qui porte un espace professionnel, CA4 du 027-c).
 */
export default async function ClientAppointmentsPage({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const shown = readShownCount(query[CLIENT_APPOINTMENTS_SHOWN_PARAM], CLIENT_HISTORY_PAGE_SIZE);
  const pagePath = clientAppointmentsHref(shown);
  const user = await requireClientAccountUser(pagePath);
  const now = new Date();
  const [screen, locale, t, tStatus, tMode, tBooking, tAgenda, tCommon, tProduct, tAccount] =
    await Promise.all([
      readScreen(user.id, now, shown),
      requestLocale(),
      getTranslations("clientAppointments"),
      getTranslations("clientAppointment.status"),
      getTranslations("booking.chooseSlot.mode"),
      getTranslations("booking.chooseSlot"),
      getTranslations("proAgenda"),
      getTranslations("common"),
      getTranslations("product"),
      getTranslations("clientAccount"),
    ]);

  const header = (
    <header className="flex flex-wrap items-center justify-between gap-x-3 border-b border-border px-4 py-1.5 min-[56em]:px-8">
      <a
        href={LANDING_PATHS[locale]}
        className="inline-flex min-h-12 items-center text-[1.125rem] no-underline"
      >
        <ProductLogo name={tProduct("name")} locale={locale} />
      </a>
      <LanguageSwitcher returnTo={pagePath} />
    </header>
  );
  const title = (
    <h1 className="font-heading text-title leading-tight font-semibold hyphens-auto min-[56em]:text-title-lg">
      {t("title")}
    </h1>
  );

  if (screen.kind === "failed") {
    // « Réessayer » : un simple lien vers la même adresse (marche sans JavaScript).
    return (
      <div className="@container/c7 flex flex-1 flex-col">
        {header}
        <main className={COLUMN_CLASSES}>
          {title}
          <Message variant="error">{t("loadFailed")}</Message>
          <a href={pagePath} className={`${buttonClassName({ variant: "secondary" })} self-start`}>
            {tCommon("retry")}
          </a>
        </main>
      </div>
    );
  }

  const isVideoShown = isVideoVisible();
  const lower = (text: string) => (locale === "fr" ? text.toLocaleLowerCase("fr") : text);

  function row(appointment: ClientAccountAppointment) {
    const { professionalDisplayName: name, professionalProfession: profession } = appointment;
    const timeZone = appointment.professionalTimeZone;
    const view = buildClientAppointmentRow(appointment, now, isVideoShown);
    const day = capitalizeFirst(
      formatClientDay(getCalendarDay(appointment.startsAt, timeZone), getCalendarDay(now, timeZone), locale),
    );
    const time = formatTimeOfDay(appointment.startsAt, timeZone, locale);
    const modeLabel = tMode(appointment.mode === "VIDEO" ? "video" : "inPerson");
    const statusLabel = tStatus(view.tag);
    const values = { name, day: lower(day), time, mode: lower(modeLabel), status: lower(statusLabel) };
    const label =
      (profession ? t("rowLabel", { ...values, profession }) : t("rowLabelNoProfession", values)) +
      (view.isVideoOpen ? t("rowVideoOpen") : "");
    const ModeIcon = appointment.mode === "VIDEO" ? VideoIcon : PinIcon;
    return (
      <li key={appointment.id} className="border-t border-border first:border-t-0">
        <ProgressLink
          href={clientAccountAppointmentPath(appointment.id)}
          data-list-row=""
          data-appointment-id={appointment.id}
          className={ROW_CLASSES}
        >
          {/* Nom lu : la phrase entière ; le texte visible est caché au lecteur d'écran plutôt que doublé. */}
          <span className="sr-only">{label}</span>
          <span
            aria-hidden="true"
            dir="auto"
            className={`row-span-2 grid size-[2.5em] shrink-0 place-items-center self-start rounded-avatar bg-avatar-bg text-[0.9375rem] font-semibold text-avatar-text @min-[40em]/c7:self-center ${NARROW_HIDDEN}`}
          >
            {initialsOf(name)}
          </span>
          <span aria-hidden="true" className="flex min-w-0 flex-col gap-0.5">
            <span className="leading-snug font-semibold">
              <bdi>{name}</bdi>
              {profession ? (
                <span className="font-normal text-text-muted">
                  {DOT_SEPARATOR}
                  <bdi>{profession}</bdi>
                </span>
              ) : null}
            </span>
            <span data-when="" className={view.isStruckThrough ? "text-text-muted line-through" : undefined}>
              {day}
              {DOT_SEPARATOR}
              <bdi>{time}</bdi>
            </span>
          </span>
          <span
            aria-hidden="true"
            className="col-start-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.9375rem] text-text-muted @min-[40em]/c7:col-start-3 @min-[40em]/c7:row-span-2 @min-[40em]/c7:row-start-1 @min-[40em]/c7:flex-col @min-[40em]/c7:items-start @max-[20em]/c7:col-start-1"
          >
            <span className="inline-flex items-center gap-1.5">
              <ModeIcon className={`size-[1.1em] ${NARROW_HIDDEN}`} />
              {modeLabel}
            </span>
            <AppointmentStatusBadge tag={view.tag} label={statusLabel} iconClassName={NARROW_HIDDEN} />
            {view.isVideoOpen ? (
              <span data-video-open="" className={`${TAG_BASE_CLASSES} bg-primary text-on-primary`}>
                {tAgenda("videoOpenNow")}
              </span>
            ) : null}
          </span>
          <NextIcon
            className={`col-start-3 row-span-2 row-start-1 text-text-muted rtl:-scale-x-100 @min-[40em]/c7:col-start-4 ${NARROW_HIDDEN}`}
          />
        </ProgressLink>
      </li>
    );
  }

  const { upcoming, past, hasMorePast, account } = screen;
  // Ticket 027-d : compte sans numéro prouvé (entré par e-mail) → aucune liste, une seule action pleine.
  const hasProvenPhone = account.provenPhoneE164 !== null;
  const hasAppointments = upcoming.length > 0 || past.length > 0;
  const isEmpty = hasProvenPhone && !hasAppointments;
  const isPhoneJustAdded = hasProvenPhone && query[CLIENT_ADDED_PARAM] === CLIENT_ADDED_PHONE_VALUE;
  const accountRowClasses =
    "grid min-h-16 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 px-4.5 py-3 @max-[20em]/c7:grid-cols-[minmax(0,1fr)]";
  const accountIconClasses = `text-primary-text ${NARROW_HIDDEN}`;

  return (
    <div className="@container/c7 flex flex-1 flex-col">
      {header}
      <main className={COLUMN_CLASSES}>
        <OfflineNotice text={tCommon("offline")} />
        <div className="flex flex-col gap-0.5">
          {title}
          {hasAppointments ? <p className="text-small text-text-muted">{tBooking("timeZoneNote")}</p> : null}
        </div>
        {/* Ticket 027-e : retour du sous-écran « Ajouter votre adresse e-mail ». */}
        <EmailAddedBanner query={query} hasProvenEmail={account.provenEmail !== null} />

        {/* Ticket 027-d : retour du sous-écran « Ajouter votre numéro », message vert qui reçoit le focus. */}
        {isPhoneJustAdded ? (
          <ArrivalMessage variant="success">
            {tAccount(hasAppointments ? "phoneAdded" : "phoneAddedEmpty")}
          </ArrivalMessage>
        ) : null}

        {hasProvenPhone ? null : (
          <section
            aria-labelledby="c7-no-phone"
            className="flex flex-col items-start gap-4 rounded-card border border-border bg-surface p-5 shadow-card"
          >
            <span
              aria-hidden="true"
              className="grid size-12 place-items-center rounded-full bg-primary-soft text-primary-text"
            >
              <ChatIcon className="size-6" />
            </span>
            <h2 id="c7-no-phone" className="text-subtitle font-semibold hyphens-auto">
              {t("noPhone.title")}
            </h2>
            <p>{t("noPhone.text")}</p>
            <ProgressLink
              href={CLIENT_ADD_PHONE_PATH}
              className={`${buttonClassName({ variant: "primary", isBlock: true })} @min-[40em]/c7:inline-flex @min-[40em]/c7:w-auto`}
            >
              {t("addPhone")}
            </ProgressLink>
          </section>
        )}

        {isEmpty ? (
          <section className="flex flex-col items-start gap-4 rounded-card border border-border bg-surface p-5 shadow-card">
            <span
              aria-hidden="true"
              className="grid size-12 place-items-center rounded-full bg-primary-soft text-primary-text"
            >
              <CalendarIcon className="size-6" />
            </span>
            <p className="text-subtitle font-semibold">{t("empty")}</p>
            <p className="text-text-muted">{t("emptyHint")}</p>
          </section>
        ) : null}

        {upcoming.length > 0 ? (
          <section aria-labelledby="c7-upcoming" className="flex flex-col gap-2">
            <h2 id="c7-upcoming" className={GROUP_TITLE_CLASSES}>
              {t("upcoming")}
            </h2>
            <ul className={CARD_CLASSES}>{upcoming.map(row)}</ul>
          </section>
        ) : null}

        {past.length > 0 ? (
          <section aria-labelledby="c7-past-title" className="flex flex-col gap-2">
            <h2 id="c7-past-title" className={GROUP_TITLE_CLASSES}>
              {t("past")}
            </h2>
            <ul id={PAST_LIST_ID} className={CARD_CLASSES}>
              {past.map(row)}
            </ul>
            <FocusAddedRow listId={PAST_LIST_ID} rowCount={past.length} />
            {hasMorePast ? (
              <ProgressLink
                href={clientAppointmentsHref(shown + CLIENT_HISTORY_PAGE_SIZE)}
                replace
                scroll={false}
                className={`${buttonClassName({ variant: "secondary", isBlock: true })} mt-1 @min-[40em]/c7:inline-flex @min-[40em]/c7:w-auto @min-[40em]/c7:self-start`}
              >
                {t("morePast")}
              </ProgressLink>
            ) : null}
          </section>
        ) : null}

        <AccountSection
          account={account}
          labels={{
            title: t("account.title"),
            phone: t("account.phone"),
            email: t("account.email"),
            both: t("account.both"),
            logout: t("logout"),
          }}
          rowClasses={accountRowClasses}
          iconClasses={accountIconClasses}
          deleteSection={<DeleteClientAccountSection pagePath={pagePath} searchParams={query} />}
        />
      </main>
    </div>
  );
}

/** Groupe « Votre compte » (secondaire) : moyens de connexion prouvés, en lecture, puis « Se déconnecter ». */
function AccountSection({
  account,
  labels,
  rowClasses,
  iconClasses,
  deleteSection,
}: {
  account: ClientAccountSummary;
  labels: { title: string; phone: string; email: string; both: string; logout: string };
  rowClasses: string;
  iconClasses: string;
  deleteSection: ReactNode;
}) {
  const { provenPhoneE164: phone, provenEmail: email } = account;
  return (
    <section aria-labelledby="c7-account" className="flex flex-col gap-2 pt-2">
      <h2 id="c7-account" className={GROUP_TITLE_CLASSES}>
        {labels.title}
      </h2>
      <ul className={CARD_CLASSES}>
        {phone ? (
          <li className={`${rowClasses} border-t border-border first:border-t-0`}>
            <ChatIcon className={iconClasses} />
            <p className="flex min-w-0 flex-col">
              <span className="font-semibold">{labels.phone}</span>
              {/* Numéro entier, de gauche à droite aussi en arabe. */}
              <span
                dir="ltr"
                data-account-phone=""
                className="self-start text-text-muted [unicode-bidi:isolate]"
              >
                {formatClientPhone(phone)}
              </span>
            </p>
          </li>
        ) : null}
        {email ? (
          <li className={`${rowClasses} border-t border-border first:border-t-0`}>
            <MailIcon className={iconClasses} />
            <p className="flex min-w-0 flex-col">
              <span className="font-semibold">{labels.email}</span>
              <span
                dir="ltr"
                data-account-email=""
                className="self-start text-text-muted [unicode-bidi:isolate]"
              >
                {email}
              </span>
            </p>
          </li>
        ) : null}
        {/* Ticket 027-e : « Ajouter mon adresse e-mail », si le compte n'a pas d'adresse prouvée. */}
        {email ? null : <AddEmailAccountRow />}
        <li className="border-t border-border first:border-t-0">
          <form action={clientSignOutAction}>
            <button
              type="submit"
              className={`${rowClasses} w-full cursor-pointer text-start font-semibold hover:bg-primary-soft`}
            >
              <LogoutIcon className={`${iconClasses} rtl:-scale-x-100`} />
              <span>{labels.logout}</span>
            </button>
          </form>
        </li>
      </ul>
      {phone && email ? <p className="px-1 text-small text-text-muted">{labels.both}</p> : null}
      {/* Ticket 027-c : « Supprimer mon compte » et son encadré de confirmation. */}
      {deleteSection}
    </section>
  );
}
