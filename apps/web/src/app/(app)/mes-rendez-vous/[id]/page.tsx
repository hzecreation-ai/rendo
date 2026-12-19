import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { CLIENT_HOME_PATH } from "../../../../auth/paths";
import { getSessionUser } from "../../../../auth/server";
import {
  clientAccountAppointmentPath,
  clientAccountCancelConfirmPath,
} from "../../../../client-account/client-account-paths";
import { ClientAppointmentScreen } from "../../../../client-appointment/client-appointment-screen";
import { BackIcon } from "../../../../components/ui/icons";
import { ProgressLink } from "../../../../navigation/progress-link";
import { getClientAccountAppointment } from "../../../../server/client-account-appointment";
import { requireClientAccountUser } from "../../../../server/client-account-guard";
import { isClientAccountVisible } from "../../../../server/feature-flags";
import { joinVideoAction, replyAction } from "./actions";

type PageParams = Promise<{ id: string }>;
type PageSearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Page jamais indexée. */
const NOT_INDEXED: Metadata["robots"] = { index: false, follow: false };

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  if (!isClientAccountVisible()) return {};
  const user = await getSessionUser();
  const appointment = user ? await getClientAccountAppointment(user.id, (await params).id) : null;
  if (!appointment) return { robots: NOT_INDEXED };
  const t = await getTranslations("clientAppointment");
  return { title: t("pageTitle", { name: appointment.professional.displayName }), robots: NOT_INDEXED };
}

/**
 * Écran C4 « Votre rendez-vous » ouvert depuis « Mes rendez-vous » (ticket 027-b, CA3 ; maquette C7, partie 2.2 et
 * planches 6a, 6b) : **même contenu et mêmes actions** que `/rdv/{jeton}` (`ClientAppointmentScreen`), dans le thème du
 * professionnel du rendez-vous (mise en page). L'accès vient de la session et du numéro prouvé du compte
 * (`forClientAccount`), sans jeton. Seul ajout : le lien « Mes rendez-vous » en haut, vers la liste.
 *
 * Sans session : C6, puis retour ici. Identifiant mal formé, rendez-vous d'un autre client, fiche sans le numéro
 * prouvé du compte : « introuvable » (404), jamais « interdit » (on ne dit pas qu'un rendez-vous existe).
 */
export default async function ClientAccountAppointmentPage({
  params,
  searchParams,
}: {
  params: PageParams;
  searchParams: PageSearchParams;
}) {
  const { id } = await params;
  const user = await requireClientAccountUser(clientAccountAppointmentPath(id));
  const appointment = await getClientAccountAppointment(user.id, id);
  if (!appointment) notFound();
  const t = await getTranslations("clientAppointments");

  return (
    <ClientAppointmentScreen
      managed={appointment}
      query={await searchParams}
      paths={{ self: clientAccountAppointmentPath(id), cancelConfirm: clientAccountCancelConfirmPath(id) }}
      actions={{
        confirm: replyAction.bind(null, id, "CONFIRM"),
        cancel: replyAction.bind(null, id, "CANCEL"),
        joinVideo: joinVideoAction.bind(null, id),
      }}
      top={
        <nav className="border-b border-border bg-surface">
          <div className="mx-auto w-full px-2 min-[56em]:max-w-[35rem] min-[56em]:px-4">
            <ProgressLink
              href={CLIENT_HOME_PATH}
              aria-label={t("backLabel")}
              className="inline-flex min-h-12 items-center gap-1.5 px-2 font-semibold text-primary-text underline underline-offset-[3px]"
            >
              <BackIcon className="shrink-0 rtl:-scale-x-100" />
              {t("back")}
            </ProgressLink>
          </div>
        </nav>
      }
    />
  );
}
