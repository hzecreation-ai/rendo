/**
 * Textes de l'écran C5, déjà traduits par le serveur (clés `video.*` du ticket 022-c, fixées par le PO le
 * 2026-12-17). Le nom de l'autre personne est remplacé par `TEXT_MARKER` (`booking/booking-header.tsx`) : l'écran
 * le remet dans un `<bdi>`, pour qu'un nom écrit en lettres latines garde son ordre dans une phrase arabe.
 */
export interface VideoCallLabels {
  /** `video.prejoin.title` (client) ou `video.prejoin.titlePro` (professionnel, nom déjà dedans). */
  title: string;
  roomTitle: string;
  permissionHint: string;
  waitingPermission: string;
  preview: string;
  you: string;
  enter: string;
  entering: string;
  notRecorded: string;
  controls: string;
  micOn: string;
  micOff: string;
  cameraOn: string;
  cameraOff: string;
  hangUp: string;
  otherImage: string;
  waitingForOther: string;
  otherJoined: string;
  otherLeft: string;
  cameraDenied: string;
  audioOnly: string;
  permissionsDenied: string;
  howTo: string;
  enterAnyway: string;
  deviceUnavailable: string;
  leftTitle: string;
  /** `video.left.text` : client seulement. */
  leftText?: string;
  rejoin: string;
  /** `video.prejoin.back` : professionnel seulement. */
  back?: string;
  retry: string;
  /** `common.error.generic` : refus du serveur, en attendant les pages du ticket 022-e. */
  entryFailed: string;
}
