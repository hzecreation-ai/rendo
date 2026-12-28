import { buildAgendaHref, isBookingPageClosed } from "@rdv/domain";
import type { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import type { AgendaPayload } from "../../../../../agenda/agenda-payload";
import { PRO_LINK_PATH, PRO_SLOTS_PATH } from "../../../../../auth/paths";
import { buttonClassName } from "../../../../../components/ui/button";
import { LinkIcon } from "../../../../../components/ui/icons";
import { Message } from "../../../../../components/ui/message";
import { SubscriptionBanner } from "../../../../../pro-subscription/subscription-banner";
import {
  type SubscriptionBannerView,
  getAgendaBanner,
} from "../../../../../pro-subscription/subscription-view";
import {
  type AgendaSearchParams,
  agendaScopeOf,
  loadAgenda,
  readAgendaRequest,
  requestLocale,
} from "../../../../../server/agenda/agenda-request-context";
import { areRemindersVisible, isVideoVisible } from "../../../../../server/feature-flags";
import { readShownSubscription } from "../../../../../server/pro-subscription";
import { requireReadyPro } from "../../../../../server/pro-guard";
import { AgendaScreen } from "./agenda-screen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proAgenda");
  return { title: `${t("title")} · Rendo` };
}

const TITLE_CLASSES = "font-heading text-title leading-tight font-semibold @min-[48em]/frame:text-title-lg";

type FirstAgenda =
  | {
      payload: AgendaPayload;
      viewsVisible: boolean;
      banner: SubscriptionBannerView | null;
      isLinkInvited: boolean;
    }
  | { payload: null; retryHref: string };

/** Premier affichage : les données de la période, ou `null` si elles n'ont pas pu être lues (état 4i). */
async function readFirstAgenda(params: AgendaSearchParams): Promise<FirstAgenda> {
  // Garde hors du `try` : ses renvois (P1, P2) sont laissés à Next.js.
  const { professional } = await requireReadyPro();
  const now = new Date();
  const request = await readAgendaRequest(params, professional, now);
  try {
    const scope = agendaScopeOf(professional);
    const [subscription, payload] = await Promise.all([
      readShownSubscription(professional.id, now),
      loadAgenda({
        scope,
        timeZone: professional.timeZone,
        locale: await requestLocale(),
        view: request.view,
        day: request.day,
        // « Nouveau » = enregistré après cet instant du serveur (S-036), gardé par le navigateur tant que la page vit.
        since: now,
        now,
        isVideoVisible: isVideoVisible(),
        isRemindersVisible: areRemindersVisible(),
      }),
    ]);
    const slots = subscription.kind === "SHOWN" ? await scope.listWeeklyAvailabilities() : [];
    // Agenda vide : pas d'invitation à envoyer un lien par lequel aucun client ne peut réserver (ticket 059-j, PO).
    const isLinkInvited = subscription.kind !== "SHOWN" || !isBookingPageClosed(subscription.status, slots);
    return {
      payload,
      isLinkInvited,
      viewsVisible: request.viewsVisible,
      // Lecture impossible : l'agenda s'affiche sans bandeau (ticket 059-j, CA8).
      banner: subscription.kind === "SHOWN" ? getAgendaBanner(subscription.status, slots, now) : null,
    };
  } catch (error) {
    unstable_rethrow(error);
    console.error("Agenda : premier affichage impossible", { name: (error as Error | null)?.name });
    return {
      payload: null,
      retryHref: buildAgendaHref({
        view: request.view,
        day: request.day,
        viewsVisible: request.viewsVisible,
      }),
    };
  }
}

/**
 * Agenda du professionnel, accueil de son espace (écran P5, ticket 016-a ; maquette `p5-agenda.md`, version 2 ;
 * ADR 008). Trois affichages, Jour, Semaine et Mois (tickets 016-a à 016-c), avec le sélecteur, les flèches et
 * « Aujourd'hui », le bouton « Votre lien de réservation » (décision 38), la mise à jour toutes les 30 s. Le serveur
 * choisit l'affichage (adresse `?view=`, sinon le choix retenu sur l'appareil, sinon Jour sur téléphone et Semaine
 * ailleurs) et le jour (`?date=`, sinon aujourd'hui), et prépare toutes les heures ; la page entière marche sans
 * JavaScript. Interrupteur `AGENDA_VIEWS_VISIBLE` éteint (filet de l'ADR 008, point 6) : affichage Jour seul, sans
 * sélecteur. Tant que la mise en route n'est pas finie, retour à P2 (ticket 009, CA6). Aucune mention de fuseau
 * (décision 26).
 */
export default async function ProAgendaPage({ searchParams }: { searchParams: Promise<AgendaSearchParams> }) {
  const [first, t, tCommon] = await Promise.all([
    searchParams.then(readFirstAgenda),
    getTranslations("proAgenda"),
    getTranslations("common"),
  ]);

  if (!first.payload) {
    // État 4i : « Réessayer » plein (un simple lien vers la même adresse, sans JavaScript), le lien à contour.
    return (
      <>
        <h1 className={TITLE_CLASSES}>{t("title")}</h1>
        <Message variant="error">{t("loadFailed")}</Message>
        <a href={first.retryHref} className={`${buttonClassName()} self-start`}>
          {tCommon("retry")}
        </a>
        <a href={PRO_LINK_PATH} className={buttonClassName({ variant: "secondary", isBlock: true })}>
          <LinkIcon />
          {t("openLink")}
        </a>
      </>
    );
  }

  // Textes dont l'agenda a besoin dans le navigateur (dates, nombres, annonces) : seulement ceux-là.
  const [messages, locale] = await Promise.all([getMessages(), requestLocale()]);
  // Le bandeau d'abonnement est rendu ici : ses textes ne partent pas dans le navigateur.
  const agendaMessages: Partial<typeof messages.proAgenda> = { ...messages.proAgenda };
  delete agendaMessages.subscriptionBanner;
  return (
    <NextIntlClientProvider
      messages={{
        proAgenda: agendaMessages,
        proSlots: { mode: messages.proSlots.mode },
        common: { retry: messages.common.retry, loading: messages.common.loading },
      }}
    >
      <AgendaScreen
        initial={first.payload}
        viewsVisible={first.viewsVisible}
        linkPath={PRO_LINK_PATH}
        slotsPath={PRO_SLOTS_PATH}
        isLinkInvited={first.isLinkInvited}
        isBannerAboutMissingSlots={first.banner?.key === "noInPerson"}
        subscriptionBanner={
          first.banner ? <SubscriptionBanner banner={first.banner} locale={locale} /> : null
        }
      />
    </NextIntlClientProvider>
  );
}
