import type { ProAppointmentDetail } from "@rdv/db";
import {
  type Locale,
  type MessageDetail,
  type ReminderKind,
  type ReminderStatus,
  capitalizeFirst,
  formatAgendaDay,
  formatTimeOfDay,
  getCalendarDay,
  getClientReply,
  getMessageDetail,
  sortProMessages,
} from "@rdv/domain";
import { getTranslations } from "next-intl/server";
import type { ComponentType, SVGProps } from "react";
import { AlertIcon, CheckIcon, ClockIcon, DashIcon, DoubleCheckIcon, EyeIcon } from "../components/ui/icons";

const KIND_KEYS: Record<ReminderKind, "dayBefore" | "hourBefore" | "cancellation"> = {
  DAY_BEFORE: "dayBefore",
  HOUR_BEFORE: "hourBefore",
  CANCELLED_BY_PROFESSIONAL: "cancellation",
};

/**
 * Mot, icône et couleur de chaque état (maquette P6, partie 2.4) : toujours le mot et l'icône, jamais la couleur
 * seule ; pas de reproduction des coches bleues de WhatsApp.
 */
const STATUS_STYLES: Record<
  ReminderStatus,
  {
    key: "planned" | "sent" | "delivered" | "read" | "failed" | "skipped";
    classes: string;
    Icon: ComponentType<SVGProps<SVGSVGElement>>;
  }
> = {
  PLANNED: { key: "planned", classes: "text-text-muted", Icon: ClockIcon },
  SENT: { key: "sent", classes: "text-success", Icon: CheckIcon },
  DELIVERED: { key: "delivered", classes: "text-success", Icon: DoubleCheckIcon },
  READ: { key: "read", classes: "text-success", Icon: EyeIcon },
  FAILED: { key: "failed", classes: "text-danger", Icon: AlertIcon },
  SKIPPED: { key: "skipped", classes: "text-cancelled", Icon: DashIcon },
};

const SKIP_KEYS = { CANCELLED: "cancelled", BOOKED_LATE: "bookedLate", LATE: "late" } as const;

/** Séparateur des morceaux de la phrase lue (« Rappel de la veille, lu, envoyé le… »). */
const LIST_SEPARATOR: Record<Locale, string> = { fr: ", ", ar: "، " };

/**
 * Carte « Messages WhatsApp » de P6 (ticket 021-f, CA2 et CA3 ; maquette `p6-rendez-vous.md`, parties 2.1, 2.4,
 * 2.5 et 6) : en tête, la réponse du client ; puis une ligne par message enregistré (annulation, veille, une heure
 * avant), avec son état en mot et en icône, et une date, la phrase d'un échec ou la raison d'un « Pas envoyé ».
 * Chaque ligne est lue d'un seul tenant. Affichée seulement avec l'interrupteur `REMINDERS_VISIBLE` (CA4) : c'est la
 * page qui décide. Heures du Maroc, sans mention de fuseau (décision 26).
 */
export async function MessagesCard({
  detail,
  timeZone,
  locale,
  className = "",
}: {
  detail: ProAppointmentDetail;
  timeZone: string;
  locale: Locale;
  className?: string;
}) {
  const t = await getTranslations("proAppointment.messages");
  const at = (instant: Date) => ({
    day: formatAgendaDay(getCalendarDay(instant, timeZone), locale),
    time: formatTimeOfDay(instant, timeZone, locale),
  });
  const lower = (text: string) => (locale === "fr" ? text.toLocaleLowerCase("fr") : text);
  const lowerFirst = (text: string) =>
    locale === "fr" ? `${text.charAt(0).toLocaleLowerCase("fr")}${text.slice(1)}` : text;

  const reply = getClientReply(detail);
  const replyText =
    reply.kind === "CONFIRMED"
      ? t("reply.confirmed", at(reply.at))
      : reply.kind === "CANCELLED"
        ? t("reply.cancelled", at(reply.at))
        : t("reply.none");

  const detailText = (messageDetail: MessageDetail): string | null => {
    switch (messageDetail.kind) {
      case "PLANNED_AT":
        return capitalizeFirst(t("plannedAt", at(messageDetail.at)));
      case "PLANNED_SOON":
        return t("plannedSoon");
      case "SENT_AT":
        return t("sentAt", at(messageDetail.at));
      case "FAILED":
        return t(messageDetail.failure === "NO_WHATSAPP" ? "error.noWhatsApp" : "error.other");
      case "SKIPPED":
        return t(`skipped.${SKIP_KEYS[messageDetail.reason]}`);
      case "NONE":
        return null;
    }
  };

  const messages = sortProMessages(detail.messages);

  return (
    <section
      aria-labelledby="p6-messages"
      data-messages-card=""
      className={`flex flex-col gap-3 rounded-card border border-border bg-surface p-4 shadow-card @min-[56em]/frame:p-5 ${className}`}
    >
      <h2 id="p6-messages" className="text-[1.0625em] font-semibold">
        {t("title")}
      </h2>
      <p
        data-client-reply={reply.kind}
        className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-primary-soft px-3.5 py-3 @max-[13em]/frame:px-[8px]"
      >
        <span className="font-semibold">{t("reply.label")}</span>
        <span>{replyText}</span>
      </p>
      {messages.length > 0 ? (
        <ul className="flex flex-col">
          {messages.map((message) => {
            const status = STATUS_STYLES[message.status];
            const kindLabel = t(`kind.${KIND_KEYS[message.kind]}`);
            const statusLabel = t(`status.${status.key}`);
            const messageDetail = getMessageDetail(message, detail);
            const text = detailText(messageDetail);
            const spoken = [kindLabel, lower(statusLabel), text === null ? null : lowerFirst(text)]
              .filter((part) => part !== null)
              .join(LIST_SEPARATOR[locale]);
            return (
              <li
                key={message.kind}
                data-message-kind={message.kind}
                data-message-status={message.status}
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-0.5 border-t border-border py-3 first:border-t-0 first:pt-0 last:pb-0 @max-[20em]/frame:grid-cols-[minmax(0,1fr)]"
              >
                {/* Phrase lue d'un seul tenant (maquette, partie 6) ; le texte visible est caché au lecteur d'écran. */}
                <span className="sr-only">{spoken}</span>
                <span aria-hidden="true" className="font-semibold">
                  {kindLabel}
                </span>
                <span
                  aria-hidden="true"
                  className={`inline-flex items-center gap-1.5 justify-self-end font-semibold whitespace-nowrap @max-[20em]/frame:justify-self-start ${status.classes}`}
                >
                  <status.Icon className="size-[1.1em] @max-[20em]/frame:hidden" />
                  {statusLabel}
                </span>
                {text !== null ? (
                  <span
                    aria-hidden="true"
                    className={`col-span-full text-small ${messageDetail.kind === "FAILED" ? "text-text" : "text-text-muted"}`}
                  >
                    {text}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
