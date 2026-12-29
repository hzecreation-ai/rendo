import { forProfessional, getDb, getProfessionalSubscription } from "@rdv/db";
import {
  DISPLAY_NAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH,
  PROFESSION_MAX_LENGTH,
  formatClientPhone,
  formatTimeOfDay,
} from "@rdv/domain";
import { isLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { PRO_ACCOUNT_PATH, PRO_SETTINGS_PATH, PRO_WHATSAPP_LOGIN_PATH } from "../../../../../../auth/paths";
import {
  CalendarCheckIcon,
  CalendarIcon,
  ChatIcon,
  ClockIcon,
  TrashIcon,
} from "../../../../../../components/ui/icons";
import type { AccountFormState } from "../../../../../../pro-account/account-flow";
import { bookingLinkOf, displayedLinkOf, splitAroundLink } from "../../../../../../pro-link/booking-link";
import { DeleteAccountControls } from "../../../../../../pro-account/delete-account-controls";
import {
  DELETE_ACCOUNT_CONFIRM_PARAM,
  type DeleteConfirmLine,
  deleteConfirmLines,
  isDeleteAccountConfirmRequested,
} from "../../../../../../pro-account/delete-account-flow";
import { withParam } from "../../../../../../pro-appointment/pro-appointment-flow";
import { COUNT_MARKER, MAX_MARKER } from "../../../../../../pro-profile/counter-template";
import { siteOrigin } from "../../../../../../seo/site";
import { areRemindersVisible, isProWhatsAppLoginVisible } from "../../../../../../server/feature-flags";
import { requireReadyPro } from "../../../../../../server/pro-guard";
import { proLoginPhoneOf } from "../../../../../../server/pro-login-phone";
import { readSubscriptionConfig } from "../../../../../../server/subscription-config";
import { formatSubscriptionDate } from "../../../../../../subscription/subscription-date";
import { ProMenuFrame } from "../../menu-frame";
import { type AccountLabels, AccountForm } from "./account-form";
import { deleteAccountAction } from "./actions";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const CONFIRM_LINE_CLASSES = "flex items-start gap-2.5";
const CONFIRM_ICON_CLASSES = "mt-[0.15em] flex-none text-text-muted @max-[20em]/frame:hidden";

/** Icône de chaque ligne de l'encadré « Supprimer votre compte ? » (comme l'encadré de P8). */
const LINE_ICONS: Record<Exclude<DeleteConfirmLine["key"], "final">, typeof TrashIcon> = {
  upcoming: CalendarIcon,
  soon: ClockIcon,
  noUpcoming: CalendarIcon,
  message: ChatIcon,
  noMessage: ChatIcon,
  erase: TrashIcon,
  subscription: CalendarCheckIcon,
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proAccount");
  return { title: t("pageTitle") };
}

/**
 * Écran P11 « Votre compte » (ticket 034 ; maquette `p11-votre-compte.md`, validée le 2026-12-18, décision 50) :
 * le professionnel corrige son nom affiché et son métier. Son lien ne change pas (architecture partie 5.5) ; la
 * page du lien, l'aperçu du lien et les rappels à venir lisent le nom au moment où ils servent (CA3). Ouvert par la
 * ligne « Votre compte » des Réglages et par le nom en bas du menu de côté.
 *
 * Écran secondaire des Réglages (comme P3 sous les Réglages) : sur téléphone, barre du haut avec la flèche
 * « Retour aux réglages » et sans menu du bas ; sur ordinateur, le lien « Réglages » au-dessus du titre.
 *
 * En bas : « Supprimer votre compte » (ticket 036). L'encadré de confirmation dit l'effet, avec les nombres lus à
 * son ouverture (`getAccountDeletionSummary`) ; `?supprimer` l'ouvre sans JavaScript. S'il
 * reste du temps payé, il dit aussi que l'abonnement prendra fin, avec son échéance (ticket 059-o).
 */
export default async function ProAccountPage({ searchParams }: { searchParams: SearchParams }) {
  const { user, account, professional } = await requireReadyPro();
  const query = await searchParams;
  const now = new Date();
  const opening = readSubscriptionConfig(process.env, now);
  const scope = forProfessional(getDb(), professional.id);
  const [slug, summary, subscription] = await Promise.all([
    // Montrer le lien le fige (ticket 060) : la phrase « Votre lien ne change pas » est vraie.
    scope.freezeSlug(),
    scope.getAccountDeletionSummary(now),
    opening.isOpen ? getProfessionalSubscription(getDb(), professional.id, opening, now) : null,
  ]);
  const requestLocale = await getLocale();
  const locale = isLocale(requestLocale) ? requestLocale : "fr";
  const [t, tProfile, tCommon, tSettings] = await Promise.all([
    getTranslations("proAccount"),
    getTranslations("proProfile"),
    getTranslations("common"),
    getTranslations("proSettings"),
  ]);
  const loginPhone = proLoginPhoneOf(account);
  const isWhatsAppLoginOn = isProWhatsAppLoginVisible();
  const link = displayedLinkOf(bookingLinkOf(siteOrigin(process.env), slug));

  // Champs : les clés de P2, un seul texte et une seule règle (fiche du ticket, « Textes exacts »).
  const labels: AccountLabels = {
    title: t("title"),
    intro: t("intro"),
    back: tSettings("back"),
    nameLabel: tProfile("nameLabel"),
    nameHint: tProfile("nameHint"),
    professionLabel: tProfile("professionLabel"),
    optional: tCommon("optional"),
    professionHint: tProfile("professionHint"),
    counterTemplate: tProfile("counter", { n: COUNT_MARKER, max: MAX_MARKER }),
    linkUnchanged: splitAroundLink(t("linkUnchanged", { link }), link),
    save: t("save"),
    saving: tCommon("saving"),
    offline: tCommon("offline"),
    saveFailed: t("error.saveFailed"),
    loginTitle: t("login.title"),
    loginEmail: t("login.email"),
    loginPhone: t("login.phone"),
    loginPrivate: t("login.private"),
    loginChange: t("login.change"),
    loginChangeLabel: t("login.changeLabel"),
    loginUnverified: t("login.unverified"),
    errors: {
      nameRequired: tProfile("error.nameRequired"),
      nameTooShort: tProfile("error.nameTooShort", { min: DISPLAY_NAME_MIN_LENGTH }),
      nameTooLong: tProfile("error.nameTooLong", { max: DISPLAY_NAME_MAX_LENGTH }),
      professionTooLong: tProfile("error.professionTooLong", { max: PROFESSION_MAX_LENGTH }),
    },
  };

  const confirmLines = deleteConfirmLines(summary, now, areRemindersVisible(), subscription);
  const lineText = (line: DeleteConfirmLine): string => {
    switch (line.key) {
      case "upcoming":
        return t("deleteConfirm.upcoming", { n: line.n });
      case "soon":
        // Heure locale du professionnel, sans mention du fuseau sur ses écrans (décision 26).
        return t("deleteConfirm.soon", {
          n: line.n,
          time: formatTimeOfDay(line.startsAt, professional.timeZone, locale),
        });
      case "erase":
        return t("deleteConfirm.erase", { n: line.n });
      case "subscription":
        return t("deleteConfirm.subscription", { date: formatSubscriptionDate(line.dueOn, locale) });
      default:
        return t(`deleteConfirm.${line.key}`);
    }
  };
  const deleteBody = (
    <>
      <ul className="flex flex-col gap-2.5">
        {confirmLines.map((line) => {
          if (line.key === "final") return null;
          const Icon = LINE_ICONS[line.key];
          return (
            <li key={line.key} className={CONFIRM_LINE_CLASSES} data-confirm-line={line.key}>
              <Icon className={CONFIRM_ICON_CLASSES} />
              <span>{lineText(line)}</span>
            </li>
          );
        })}
      </ul>
      <p>
        <strong className="font-semibold">{t("deleteConfirm.final")}</strong>
      </p>
    </>
  );

  const initialState: AccountFormState = {
    values: { displayName: professional.displayName, profession: professional.profession },
    errors: {},
    isSaveFailed: false,
  };

  return (
    <ProMenuFrame
      current="settings"
      secondary={{ backHref: PRO_SETTINGS_PATH, backLabel: tSettings("backLabel"), title: t("title") }}
    >
      <AccountForm
        labels={labels}
        initialState={initialState}
        backHref={PRO_SETTINGS_PATH}
        login={{
          email: user.email,
          // Ticket 040-c : le numéro prouvé, sinon le numéro déclaré sur P2 (ticket 009). Avec l'interrupteur seulement :
          // « Pas encore vérifié » pour un numéro déclaré (CA4 bis), « Changer » pour un numéro prouvé.
          phone: loginPhone.phoneE164 ? formatClientPhone(loginPhone.phoneE164) : null,
          isPhoneUnverifiedShown: isWhatsAppLoginOn && !loginPhone.isProven,
          changePhoneHref: isWhatsAppLoginOn && loginPhone.isProven ? PRO_WHATSAPP_LOGIN_PATH : null,
        }}
        deleteZone={
          <DeleteAccountControls
            // Nouveaux nombres (réservation arrivée entre-temps) : encadré remis à neuf.
            key={`${summary.upcomingCount}-${summary.clientCount}`}
            labels={{
              title: t("delete.title"),
              text: t("delete.text"),
              action: t("delete.action"),
              question: t("deleteConfirm.question"),
              yes: t("deleteConfirm.yes"),
              no: t("deleteConfirm.no"),
              deleting: t("deleting"),
              deleteFailed: t("error.deleteFailed"),
            }}
            initialOpen={isDeleteAccountConfirmRequested(query)}
            openHref={withParam(PRO_ACCOUNT_PATH, DELETE_ACCOUNT_CONFIRM_PARAM)}
            closeHref={PRO_ACCOUNT_PATH}
            action={deleteAccountAction}
          >
            {deleteBody}
          </DeleteAccountControls>
        }
      />
    </ProMenuFrame>
  );
}
