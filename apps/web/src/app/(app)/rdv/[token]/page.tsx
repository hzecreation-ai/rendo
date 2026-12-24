import { type AppLocale, findBrowserLocale, isLocale, LOCALE_COOKIE } from "@rdv/i18n";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { CLIENT_HOME_PATH } from "../../../../auth/paths";
import { ClientAppointmentScreen } from "../../../../client-appointment/client-appointment-screen";
import {
  cancelConfirmPath,
  clientAppointmentPath,
} from "../../../../client-appointment/client-appointment-view";
import { LinkExpiredView } from "../../../../client-appointment/link-expired-view";
import { isClientAccountVisible } from "../../../../server/feature-flags";
import { getManagedAppointment } from "../../../../server/managed-appointment";
import { joinVideoAction, replyAction } from "./actions";

type PageParams = Promise<{ token: string }>;
type PageSearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Page jamais indexée (CA6), quel que soit le cas. */
const NOT_INDEXED: Metadata["robots"] = { index: false, follow: false };

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  const managed = await getManagedAppointment((await params).token);
  const t = await getTranslations("clientAppointment");
  return {
    title: managed ? t("pageTitle", { name: managed.professional.displayName }) : t("linkExpired.pageTitle"),
    robots: NOT_INDEXED,
  };
}

/**
 * Langues de la page « lien plus valable » : le rendez-vous n'est pas connu, donc le cookie, sinon le navigateur,
 * sinon le français puis l'arabe (maquette, partie 5).
 */
async function linkExpiredLocales(): Promise<[AppLocale, ...AppLocale[]]> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const cookieLocale = cookieStore.get(LOCALE_COOKIE)?.value;
  if (isLocale(cookieLocale)) return [cookieLocale];
  const browserLocale = findBrowserLocale(headerStore.get("accept-language"));
  return browserLocale ? [browserLocale] : ["fr", "ar"];
}

/**
 * Écran C4 « Votre rendez-vous » (ticket 021-e), ouvert par le lien personnel du rappel, sans se connecter. Thème du
 * professionnel du rendez-vous (mise en page `rdv/[token]`). Le contenu est commun avec C4 ouvert depuis « Mes
 * rendez-vous » (`ClientAppointmentScreen`, ticket 027-b).
 *
 * Rendu à chaque requête (`Cache-Control: private, no-store`, rendu dynamique de Next.js), jamais indexé. Langue :
 * cookie, sinon langue du rendez-vous (relais `proxy.ts`), sinon navigateur (S-044).
 */
export default async function ClientAppointmentPage({
  params,
  searchParams,
}: {
  params: PageParams;
  searchParams: PageSearchParams;
}) {
  const { token } = await params;
  const managed = await getManagedAppointment(token);
  if (!managed) return <LinkExpiredView locales={await linkExpiredLocales()} />;

  return (
    <ClientAppointmentScreen
      managed={managed}
      query={await searchParams}
      paths={{ self: clientAppointmentPath(token), cancelConfirm: cancelConfirmPath(token) }}
      actions={{
        confirm: replyAction.bind(null, token, "CONFIRM"),
        cancel: replyAction.bind(null, token, "CANCEL"),
        joinVideo: joinVideoAction.bind(null, token),
      }}
      myAppointmentsHref={isClientAccountVisible() ? CLIENT_HOME_PATH : null}
    />
  );
}
