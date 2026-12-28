import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { cache } from "react";
import { PRO_SETTINGS_PATH, PRO_SUBSCRIPTION_PATH } from "../../../../../../auth/paths";
import { getSessionUser } from "../../../../../../auth/server";
import { OfflineNotice } from "../../../../../../components/offline-notice";
import { Button } from "../../../../../../components/ui/button";
import { BackIcon } from "../../../../../../components/ui/icons";
import { Message } from "../../../../../../components/ui/message";
import { ProgressLink } from "../../../../../../navigation/progress-link";
import { SubscriptionCards } from "../../../../../../pro-subscription/subscription-cards";
import { getSubscriptionView } from "../../../../../../pro-subscription/subscription-view";
import { readContactEmail } from "../../../../../../server/contact-email";
import { requireReadyPro } from "../../../../../../server/pro-guard";
import { readSubscriptionPage } from "../../../../../../server/pro-subscription";
import { getProfessionalOfUser } from "../../../../../../server/request-professional";
import { areTermsPublished, termsPathFromSubscription } from "../../../../../../terms/terms-links";
import { ProMenuFrame } from "../../menu-frame";

/** Une seule lecture par requête, pour le titre de l'onglet et pour la page. */
const loadPage = cache(async (professionalId: string) => {
  const now = new Date();
  return { now, read: await readSubscriptionPage(professionalId, now) };
});

/** Page cachée : pas de titre à son nom, comme une adresse inconnue. */
export async function generateMetadata(): Promise<Metadata> {
  const user = await getSessionUser();
  const professional = user ? await getProfessionalOfUser(user.id) : null;
  if (!professional || (await loadPage(professional.id)).read.kind === "HIDDEN") return {};
  const t = await getTranslations("proSubscription");
  return { title: t("pageTitle") };
}

/**
 * Écran P12 « Votre abonnement » (ticket 059-j ; maquette `p12-votre-abonnement.md`) : `/pro/reglages/abonnement`,
 * ouvert par sa ligne des Réglages et par le bandeau de l'agenda. Où en est l'abonnement, puis « Comment payer ». Ni
 * prix, ni consignes, ni lien de paiement, et la même page partout, appli Android comprise (décision 58.1).
 *
 * Abonnement pas ouvert et compte non suspendu : page introuvable (CA6).
 */
export default async function ProSubscriptionPage() {
  const { user, professional } = await requireReadyPro();
  const { now, read } = await loadPage(professional.id);
  const view = read.kind === "SHOWN" ? getSubscriptionView(read.status, read.hasSentInstructions, now) : null;
  if (read.kind !== "FAILED" && view === null) notFound();

  const [t, tSettings, tCommon, requestLocale] = await Promise.all([
    getTranslations("proSubscription"),
    getTranslations("proSettings"),
    getTranslations("common"),
    getLocale(),
  ]);

  const locale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;

  return (
    <ProMenuFrame
      current="settings"
      secondary={{ backHref: PRO_SETTINGS_PATH, backLabel: tSettings("backLabel"), title: t("title") }}
    >
      <main className="mx-auto flex w-full max-w-[40rem] flex-1 flex-col gap-5 px-[min(1rem,16px)] pt-4 pb-6 @min-[56em]/frame:mx-0 @min-[56em]/frame:max-w-[45rem] @min-[56em]/frame:px-10 @min-[56em]/frame:pt-8 @min-[56em]/frame:pb-10">
        <div className="flex flex-col gap-2">
          <ProgressLink
            href={PRO_SETTINGS_PATH}
            className="hidden min-h-12 items-center gap-1.5 self-start px-1 font-semibold text-primary-text underline underline-offset-[3px] @min-[56em]/frame:inline-flex"
          >
            <BackIcon className="rtl:-scale-x-100" />
            {tSettings("back")}
          </ProgressLink>
          <h1 className="font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere] @min-[56em]/frame:text-title-lg">
            {t("title")}
          </h1>
        </div>
        {view ? (
          <SubscriptionCards
            view={view}
            addresses={{ contact: readContactEmail(), email: user.email }}
            locale={locale}
          />
        ) : (
          <>
            <Message variant="error">{t("error.loadFailed")}</Message>
            <OfflineNotice text={tCommon("offline")} />
            {/* Simple formulaire qui recharge l'écran : il marche aussi sans JavaScript. */}
            <form method="get" action={PRO_SUBSCRIPTION_PATH}>
              <Button type="submit" variant="secondary">
                {tCommon("retry")}
              </Button>
            </form>
          </>
        )}
        {/* Ticket 059-p : seul lien de la page, hors de « Comment payer » : il ne mène à aucun paiement. */}
        {areTermsPublished() ? (
          <a
            href={termsPathFromSubscription(locale)}
            className="inline-flex min-h-12 max-w-full items-center self-start px-1 font-semibold text-primary-text underline underline-offset-[3px] [overflow-wrap:anywhere]"
          >
            {tCommon("terms")}
          </a>
        ) : null}
      </main>
    </ProMenuFrame>
  );
}
