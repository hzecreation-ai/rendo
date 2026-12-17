/**
 * Micro ou caméra qui ne s'allument pas dans la salle de visio (ticket 022-e ; BUG-015, cas 1). Règles pures, sans
 * navigateur : un état d'échec **par appareil**, pour que le bandeau `video.error.deviceUnavailable` reste tant que
 * l'un des deux est en échec, au lieu de disparaître dès qu'une action réussit sur l'autre.
 */

export type RoomDevice = "MICROPHONE" | "CAMERA";

/** Appareils dont la dernière action (à l'entrée ou par le bouton de la salle) a échoué. */
export type DeviceFailures = Readonly<Record<RoomDevice, boolean>>;

export const NO_DEVICE_FAILURE: DeviceFailures = { MICROPHONE: false, CAMERA: false };

/** État à l'arrivée dans la salle : l'appareil choisi qui n'a pas pu être allumé. */
export function deviceFailuresAtEntry(entry: {
  hasMicFailed: boolean;
  hasCameraFailed: boolean;
}): DeviceFailures {
  return { MICROPHONE: entry.hasMicFailed, CAMERA: entry.hasCameraFailed };
}

/**
 * Après un appui sur Micro ou Caméra : seul cet appareil change. Une action réussie (allumé, ou coupé par la
 * personne) le sort de l'échec ; une action ratée l'y met. L'autre appareil garde son état.
 */
export function afterDeviceAction(
  failures: DeviceFailures,
  device: RoomDevice,
  isSuccess: boolean,
): DeviceFailures {
  return { ...failures, [device]: !isSuccess };
}

/** Le bandeau s'affiche tant que le micro **ou** la caméra est en échec. */
export function hasDeviceFailure(failures: DeviceFailures): boolean {
  return failures.MICROPHONE || failures.CAMERA;
}
