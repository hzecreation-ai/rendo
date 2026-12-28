import type { AppLocale } from "@rdv/i18n";
import { getTranslations } from "next-intl/server";
import { PRO_SETTINGS_SLOTS_PATH, PRO_SUBSCRIPTION_PATH } from "../auth/paths";
import { PauseIcon } from "../components/ui/icons";
import { Message } from "../components/ui/message";
import { ProgressLink } from "../navigation/progress-link";
import { formatSubscriptionDate } from "../subscription/subscription-date";
import type { SubscriptionBannerView } from "./subscription-view";

/**
 * Bandeau d'abonnement de l'agenda (ticket 059-j, CA4 ; maquette P12, partie 6), rendu par le serveur. Il ne se ferme
 * pas et n'est pas une alerte : elle serait relue à chaque ouverture de l'agenda. Les deux bandeaux propres à la visio
 * mènent à « Vos créneaux », où l'on peut agir (ticket 059-r).
 */
export async function SubscriptionBanner({
  banner: { variant, key, day },
  locale,
}: {
  banner: SubscriptionBannerView;
  locale: AppLocale;
}) {
  const t = await getTranslations("proAgenda.subscriptionBanner");
  const isAboutSlots = key === "videoEnds" || key === "noInPerson";
  return (
    <div data-subscription-banner="">
      <Message variant={variant} Icon={key === "suspended" ? PauseIcon : undefined}>
        <p>{t(key, day ? { [day.name]: formatSubscriptionDate(day.value, locale) } : {})}</p>
        <ProgressLink
          href={isAboutSlots ? PRO_SETTINGS_SLOTS_PATH : PRO_SUBSCRIPTION_PATH}
          className="inline-flex min-h-12 items-center font-semibold text-primary-text underline underline-offset-[3px]"
        >
          {t(isAboutSlots ? "slotsLink" : "link")}
        </ProgressLink>
      </Message>
    </div>
  );
}
