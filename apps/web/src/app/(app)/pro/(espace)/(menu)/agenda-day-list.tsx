"use client";

import { type AgendaStatus, type Locale, isCancelledAgendaStatus } from "@rdv/domain";
import { useTranslations } from "next-intl";
import type { ComponentType, SVGProps } from "react";
import type { AgendaAppointmentItem } from "../../../../../agenda/agenda-payload";
import {
  AlertIcon,
  CheckIcon,
  CrossIcon,
  DotsIcon,
  NextIcon,
  PinIcon,
  VideoIcon,
} from "../../../../../components/ui/icons";

/** Écran d'un rendez-vous (P6, ticket 018). */
export function appointmentPath(id: string): string {
  return `/pro/rendez-vous/${encodeURIComponent(id)}`;
}

const STATUS_STYLES: Record<
  AgendaStatus,
  {
    key: "booked" | "confirmed" | "cancelledByClient" | "cancelledByPro";
    classes: string;
    Icon: ComponentType<SVGProps<SVGSVGElement>>;
  }
> = {
  BOOKED: { key: "booked", classes: "bg-pending-bg text-pending", Icon: DotsIcon },
  CONFIRMED: { key: "confirmed", classes: "bg-success-bg text-success", Icon: CheckIcon },
  CANCELLED_BY_CLIENT: {
    key: "cancelledByClient",
    classes: "bg-cancelled-bg text-cancelled",
    Icon: CrossIcon,
  },
  CANCELLED_BY_PRO: { key: "cancelledByPro", classes: "bg-cancelled-bg text-cancelled", Icon: CrossIcon },
};

const TAG_CLASSES =
  "inline-flex items-center gap-1 rounded-tag px-2.5 py-0.5 text-small leading-normal font-semibold whitespace-nowrap @max-[21em]/frame:whitespace-normal";

/** Séparateur des morceaux du nom lu (« nouveau, 16 h 00 à 17 h 00, … »). */
const LIST_SEPARATOR: Record<Locale, string> = { fr: ", ", ar: "، " };

/*
 * Une ligne par rendez-vous, entièrement cliquable (action principale de l'écran, CA1). Placement selon la largeur du
 * cadre (`@container/frame`, qui suit la taille du texte) :
 * - ordinateur (48 em et plus) : heure · nom · mode · statut · chevron, sur une ligne ;
 * - téléphone : trois lignes (heure et statut, nom, mode), chevron au bout ;
 * - moins de 21 em (320 px, police à 200 %) : tout l'un sous l'autre, icônes masquées sous 20 em.
 */
const ROW_CLASSES =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 px-4 py-3 text-text no-underline " +
  "hover:bg-primary-soft @max-[21em]/frame:grid-cols-[minmax(0,1fr)] " +
  "@min-[48em]/frame:grid-cols-[9em_minmax(0,1fr)_8em_13em_1.25em] @min-[48em]/frame:gap-x-4 " +
  "@min-[48em]/frame:min-h-15 @min-[48em]/frame:px-5 @min-[48em]/frame:py-2.5";

/**
 * Liste de l'affichage Jour (ticket 016-a, CA1, CA3, CA4, CA14 ; maquette P5, partie 2.3) : déjà dans l'ordre de
 * l'agenda (préparé par le serveur). Statut en mot et en icône, « Passé » en mot, « Nouveau » en mot, « Visio
 * ouverte » en mot et en icône (ticket 022-d), « Message en échec » en mot et en icône (ticket 021-f) : rien ne dépend de la couleur seule. Nom entier, à la ligne (jamais de « … »).
 */
export function AgendaDayList({
  appointments,
  locale,
}: {
  appointments: AgendaAppointmentItem[];
  locale: Locale;
}) {
  const t = useTranslations("proAgenda");
  const tMode = useTranslations("proSlots.mode");
  const lower = (text: string) => (locale === "fr" ? text.toLocaleLowerCase("fr") : text);

  return (
    <ul className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
      {appointments.map((appointment) => {
        const status = STATUS_STYLES[appointment.status];
        const isCancelled = isCancelledAgendaStatus(appointment.status);
        const isMuted = isCancelled || appointment.isPast;
        const modeLabel = tMode(appointment.mode === "VIDEO" ? "video" : "inPerson");
        const statusLabel = t(`status.${status.key}`);
        const label = [
          appointment.isNew ? t("a11y.new") : null,
          t("appointmentLabel", {
            start: appointment.startTime,
            end: appointment.endTime,
            client: appointment.name,
            mode: lower(modeLabel),
            status: lower(statusLabel),
          }),
          appointment.isPast ? t("a11y.past") : null,
          appointment.isVideoOpen ? lower(t("videoOpenNow")) : null,
          appointment.isMessageFailed ? lower(t("messageFailed")) : null,
        ]
          .filter((part) => part !== null)
          .join(LIST_SEPARATOR[locale]);
        const ModeIcon = appointment.mode === "VIDEO" ? VideoIcon : PinIcon;
        return (
          <li key={appointment.id} className="border-t border-border first:border-t-0">
            <a
              href={appointmentPath(appointment.id)}
              data-appointment-id={appointment.id}
              className={`${ROW_CLASSES} ${appointment.isNew ? "bg-primary-soft" : ""}`}
            >
              {/*
               * Nom lu : la phrase entière (CA14). Le texte visible est caché au lecteur d'écran plutôt que doublé par
               * un `aria-label`, qui devrait reprendre mot pour mot le texte visible (règle « label-content-name-mismatch »).
               */}
              <span className="sr-only">{label}</span>
              <span
                aria-hidden="true"
                className={`col-start-1 row-start-1 font-semibold ${isMuted ? "text-text-muted" : ""} @min-[48em]/frame:col-start-1`}
              >
                {/* Arabe : la plage reste écrite de gauche à droite, début à gauche (comme l'écran P3). */}
                <bdi
                  dir={locale === "ar" ? "ltr" : undefined}
                  className="whitespace-nowrap @max-[21em]/frame:whitespace-normal"
                >
                  {t("timeRange", { start: appointment.startTime, end: appointment.endTime })}
                </bdi>
                {appointment.isPast ? (
                  <span className="block text-tiny font-normal text-text-muted">{t("past")}</span>
                ) : null}
              </span>
              <span
                aria-hidden="true"
                className={`col-start-1 row-start-2 leading-snug [overflow-wrap:anywhere] ${isCancelled ? "font-normal" : "font-semibold"} ${isMuted ? "text-text-muted" : ""} @max-[21em]/frame:row-start-3 @min-[48em]/frame:col-start-2 @min-[48em]/frame:row-start-1`}
              >
                <bdi>{appointment.name}</bdi>
              </span>
              <span
                aria-hidden="true"
                className="col-start-1 row-start-3 inline-flex items-center gap-1.5 text-message text-text-muted @max-[21em]/frame:row-start-4 @min-[48em]/frame:col-start-3 @min-[48em]/frame:row-start-1"
              >
                <ModeIcon className="@max-[20em]/frame:hidden" />
                {modeLabel}
              </span>
              <span
                aria-hidden="true"
                // Avec « Visio ouverte » (ticket 022-d), sur téléphone : étiquettes l'une sous l'autre, sinon elles
                // mangent la place de l'heure.
                className={`col-start-2 row-start-1 flex flex-wrap justify-end gap-1.5 @max-[21em]/frame:col-start-1 @max-[21em]/frame:row-start-2 @max-[21em]/frame:justify-start @min-[48em]/frame:col-start-4 @min-[48em]/frame:row-start-1 @min-[48em]/frame:justify-start ${appointment.isVideoOpen || appointment.isMessageFailed ? "@max-[48em]/frame:flex-col @max-[48em]/frame:items-end @max-[21em]/frame:flex-row @max-[21em]/frame:items-start" : ""}`}
              >
                {appointment.isNew ? (
                  <span className={`${TAG_CLASSES} bg-primary text-on-primary`}>{t("new")}</span>
                ) : null}
                <span className={`${TAG_CLASSES} ${status.classes}`}>
                  <status.Icon className="size-[1em] @max-[20em]/frame:hidden" strokeWidth={2.25} />
                  {statusLabel}
                </span>
                {/* Ticket 022-d : visio dont la fenêtre est ouverte ; un appui ouvre P6 et son « Rejoindre la visio ». */}
                {appointment.isVideoOpen ? (
                  <span data-video-open="" className={`${TAG_CLASSES} bg-primary-soft text-primary-text`}>
                    <VideoIcon className="size-[1em] @max-[20em]/frame:hidden" strokeWidth={2.25} />
                    {t("videoOpenNow")}
                  </span>
                ) : null}
                {/* Ticket 021-f : un message WhatsApp n'a pas pu partir ; le professionnel prévient lui-même son client. */}
                {appointment.isMessageFailed ? (
                  <span data-message-failed="" className={`${TAG_CLASSES} bg-danger-bg text-danger`}>
                    <AlertIcon className="size-[1em] @max-[20em]/frame:hidden" strokeWidth={2.25} />
                    {t("messageFailed")}
                  </span>
                ) : null}
              </span>
              <NextIcon className="col-start-2 row-span-2 row-start-2 self-center justify-self-end text-text-muted rtl:-scale-x-100 @max-[21em]/frame:hidden @min-[48em]/frame:col-start-5 @min-[48em]/frame:row-span-1 @min-[48em]/frame:row-start-1" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
