import {
  type Locale,
  type VideoEntryAppointment,
  formatAgendaDay,
  formatTimeOfDay,
  getCalendarDay,
} from "@rdv/domain";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import type { VideoCallInitialState } from "../../video/video-call";
import { videoPageStateOf } from "../../video/video-page-state";
import { isKnownInAppBrowser } from "../../video/video-support";

/**
 * Page de l'arrivée sur l'écran C5 (ticket 022-e, CA2 et CA3), pour le client (`/visio/{jeton}`) ou le
 * professionnel : l'entrée, ou une page d'erreur, avec l'heure du serveur. Le navigateur intégré d'une appli connue
 * (Instagram, Facebook) est reconnu ici, par son nom, pour ne rien demander à la caméra ; la page vérifie ensuite
 * les fonctions du navigateur. `null` : rendez-vous sur place (aucune visio à ouvrir).
 *
 * « Trop tôt » : « Elle ouvrira le {jour} à {heure}. », jour et heure du fuseau du professionnel (le Maroc,
 * décision 25) ; côté client, l'heure porte « (heure du Maroc, GMT) » (`time.oneZone`), côté professionnel aucune
 * mention (décision 26 ; S-026).
 */
export async function buildVideoInitialState({
  appointment,
  timeZone,
  locale,
  role,
  now = new Date(),
}: {
  appointment: VideoEntryAppointment;
  timeZone: string;
  locale: Locale;
  role: "client" | "professional";
  now?: Date;
}): Promise<VideoCallInitialState | null> {
  const userAgent = (await headers()).get("user-agent");
  const state = videoPageStateOf(appointment, now, isKnownInAppBrowser(userAgent));
  switch (state.kind) {
    case "NOT_VIDEO":
      return null;
    case "TOO_EARLY": {
      const [t, tTime] = await Promise.all([getTranslations("video"), getTranslations("time")]);
      const time = formatTimeOfDay(state.opensAt, timeZone, locale);
      const text = t("error.tooEarly.text", {
        day: formatAgendaDay(getCalendarDay(state.opensAt, timeZone), locale),
        time: role === "client" ? tTime("oneZone", { time }) : time,
      });
      return { kind: "TOO_EARLY", text, opensInMs: state.opensInMs };
    }
    case "ENTRY":
      return { kind: "ENTRY" };
    case "UNSUPPORTED_BROWSER":
      return { kind: "UNSUPPORTED_BROWSER" };
    default:
      return { kind: state.kind };
  }
}
