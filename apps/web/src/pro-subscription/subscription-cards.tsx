import type { AppLocale } from "@rdv/i18n";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { AlertIcon, CheckIcon, ClockIcon, PauseIcon } from "../components/ui/icons";
import { splitAroundLink } from "../pro-link/booking-link";
import { formatSubscriptionDate } from "../subscription/subscription-date";
import type { SubscriptionLine, SubscriptionStatusKey, SubscriptionView } from "./subscription-view";

/** Grâce en orangé, arrêt en gris, jamais framboise (maquette P12, partie 3). La couleur n'est jamais seule. */
const TAGS: Record<SubscriptionStatusKey, { classes: string; Icon: typeof AlertIcon }> = {
  trial: { classes: "bg-primary-soft text-primary-text", Icon: ClockIcon },
  active: { classes: "bg-success-bg text-success", Icon: CheckIcon },
  grace: { classes: "bg-pending-bg text-pending", Icon: AlertIcon },
  suspended: { classes: "bg-cancelled-bg text-cancelled", Icon: PauseIcon },
};

const CARD_CLASSES =
  "flex flex-col items-start gap-3 rounded-card border border-border bg-surface p-5 shadow-card " +
  "[overflow-wrap:anywhere] @max-[16em]/subscription:p-3";

/**
 * Les deux cartes de « Votre abonnement » (ticket 059-j ; maquette P12). Page à lire : aucun bouton ni lien, les
 * adresses e-mail sont du texte. Une adresse absente (`null`, réglage manquant) retire la phrase qui la cite.
 */
export async function SubscriptionCards({
  view,
  addresses,
  locale,
}: {
  view: SubscriptionView;
  addresses: { contact: string | null; email: string };
  locale: AppLocale;
}) {
  const t = await getTranslations("proSubscription");
  const { classes, Icon } = TAGS[view.status];

  function textOf({ key, day, address }: SubscriptionLine): ReactNode {
    if (day) return t(key, { [day.name]: formatSubscriptionDate(day.value, locale) });
    if (!address) return t(key);
    const value = addresses[address];
    if (value === null) return null;
    // De gauche à droite, même dans une phrase arabe.
    const parts = splitAroundLink(t(key, { [address]: value }), value);
    return (
      <>
        {parts.before}
        <bdi dir="ltr">{parts.link}</bdi>
        {parts.after}
      </>
    );
  }

  const linesOf = (
    lines: readonly SubscriptionLine[],
    classesOf: (line: SubscriptionLine, index: number) => string,
  ) =>
    lines.map((line, index) => {
      const text = textOf(line);
      return text === null ? null : (
        <p key={line.key} className={classesOf(line, index)}>
          {text}
        </p>
      );
    });

  return (
    <div className="@container/subscription flex flex-col gap-5">
      <div className={CARD_CLASSES}>
        <span
          data-subscription-status={view.status}
          className={`inline-flex max-w-full items-center gap-1 rounded-tag px-2.5 py-0.5 text-small leading-normal font-semibold ${classes}`}
        >
          <Icon className="size-[1em] @max-[16em]/subscription:hidden" strokeWidth={2.25} />
          {t(`status.${view.status}`)}
        </span>
        {linesOf(view.situation, (_line, index) =>
          index === 0 ? "text-[1.125em] leading-[1.45] font-semibold rtl:leading-[1.65]" : "",
        )}
      </div>
      {view.howToPay ? (
        <section aria-labelledby="subscription-how-to-pay" className={CARD_CLASSES}>
          <h2 id="subscription-how-to-pay" className="text-[1.125em] leading-snug font-semibold">
            {t("howToPay.title")}
          </h2>
          {linesOf(view.howToPay, ({ key }) => (key === "howToPay.contact" ? "text-text-muted" : ""))}
        </section>
      ) : null}
    </div>
  );
}
