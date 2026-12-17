import { getMessages, getTranslations } from "next-intl/server";
import { TEXT_MARKER } from "../../booking/booking-header";
import type { VideoCallLabels } from "../../video/video-labels";

/**
 * Textes de l'écran C5 (tickets 022-c et 022-e), dans la langue de la page. `{name}` et `{client}` deviennent `TEXT_MARKER` : l'écran y remet le
 * nom de l'autre personne, isolé. Le professionnel a son titre (« Visio avec {client} ») et « Retour au rendez-vous » ;
 * le client a « Votre visio » et « Vous pouvez fermer cette page. ».
 */
export async function buildVideoCallLabels(role: "client" | "professional"): Promise<VideoCallLabels> {
  // Textes de la page « Vous avez quitté la visio », lus tels quels dans les messages (sans variable) : le
  // garde-fou « gauche / droite en dur » (`tests/logical-properties.test.ts`) prendrait leur clé pour une position.
  const [t, tCommon, tAppointment, tClient, messages] = await Promise.all([
    getTranslations("video"),
    getTranslations("common"),
    getTranslations("appointment"),
    getTranslations("clientAppointment"),
    getMessages(),
  ]);
  const afterCall = messages.video.left;
  const name = { name: TEXT_MARKER };
  const isClient = role === "client";
  return {
    title: isClient ? t("prejoin.title") : t("prejoin.titlePro", { client: TEXT_MARKER }),
    roomTitle: t("room.title", name),
    permissionHint: t("prejoin.permissionHint", name),
    waitingPermission: t("prejoin.waitingPermission"),
    preview: t("prejoin.preview"),
    you: t("you"),
    enter: t("prejoin.enter"),
    entering: t("prejoin.entering"),
    notRecorded: t("prejoin.notRecorded"),
    controls: t("room.controls"),
    micOn: t("room.mic.on"),
    micOff: t("room.mic.off"),
    cameraOn: t("room.camera.on"),
    cameraOff: t("room.camera.off"),
    hangUp: t("room.hangUp"),
    otherImage: t("room.otherImage", name),
    waitingForOther: t("room.waitingForOther", name),
    otherJoined: t("room.otherJoined", name),
    otherLeft: t("room.otherLeft", name),
    cameraDenied: t("error.cameraDenied", name),
    audioOnly: t("audioOnly"),
    permissionsDenied: t("error.permissionsDenied", name),
    howTo: t("permissions.howTo"),
    enterAnyway: t("enterAnyway"),
    deviceUnavailable: t("error.deviceUnavailable"),
    leftTitle: afterCall.title,
    leftText: isClient ? afterCall.text : undefined,
    rejoin: afterCall.rejoin,
    back: isClient ? undefined : t("prejoin.back"),
    retry: tCommon("retry"),
    networkWeak: t("network.weak"),
    networkWeakOther: t("network.weakOther", name),
    reconnecting: t("network.reconnecting"),
    connectionLostTitle: t("error.connectionLost.title"),
    connectionLostText: t("error.connectionLost.text"),
    unsupportedTitle: t("error.unsupportedBrowser.title"),
    unsupportedText: t("error.unsupportedBrowser.text"),
    unsupportedMenuHint: t("error.unsupportedBrowser.menuHint"),
    copyLink: t("copyLink"),
    linkCopied: t("linkCopied"),
    tooEarlyTitle: t("error.tooEarly.title"),
    tooEarlyHint: isClient ? t("error.tooEarly.hint") : undefined,
    openNow: tAppointment("videoOpenNow"),
    endedTitle: t("error.ended.title"),
    endedText: t("error.ended.text"),
    cancelledTitle: t("error.cancelled.title"),
    cancelledText: t("error.cancelled.text"),
    rebook: isClient ? tClient("rebook") : undefined,
    roomFullTitle: t("error.roomFull.title"),
    roomFullText: t("error.roomFull.text"),
    serverUnavailable: t("error.serverUnavailable"),
    openedElsewhereTitle: t("error.openedElsewhere.title"),
    openedElsewhereText: t("error.openedElsewhere.text"),
  };
}
