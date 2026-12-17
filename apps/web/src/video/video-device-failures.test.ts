import { describe, expect, it } from "vitest";
import {
  NO_DEVICE_FAILURE,
  afterDeviceAction,
  deviceFailuresAtEntry,
  hasDeviceFailure,
} from "./video-device-failures";

// BUG-015, cas 1 (M2) : un état d'échec par appareil ; le bandeau reste tant que l'un des deux est en échec.
describe("bandeau « micro ou caméra » de la salle", () => {
  it("aucun bandeau sans échec", () => {
    expect(hasDeviceFailure(NO_DEVICE_FAILURE)).toBe(false);
  });

  it("micro en échec puis caméra coupée avec succès : le bandeau reste", () => {
    const micFailed = afterDeviceAction(NO_DEVICE_FAILURE, "MICROPHONE", false);
    expect(hasDeviceFailure(micFailed)).toBe(true);
    const afterCamera = afterDeviceAction(micFailed, "CAMERA", true);
    expect(hasDeviceFailure(afterCamera)).toBe(true);
  });

  it("micro en échec puis micro rallumé : le bandeau disparaît", () => {
    const micFailed = afterDeviceAction(NO_DEVICE_FAILURE, "MICROPHONE", false);
    expect(hasDeviceFailure(afterDeviceAction(micFailed, "MICROPHONE", true))).toBe(false);
  });

  it("caméra en échec puis micro coupé avec succès : le bandeau reste ; caméra coupée : il disparaît", () => {
    const cameraFailed = afterDeviceAction(NO_DEVICE_FAILURE, "CAMERA", false);
    const afterMic = afterDeviceAction(cameraFailed, "MICROPHONE", true);
    expect(hasDeviceFailure(afterMic)).toBe(true);
    expect(hasDeviceFailure(afterDeviceAction(afterMic, "CAMERA", true))).toBe(false);
  });

  it("les deux en échec : le bandeau reste jusqu'à ce que les deux soient réglés", () => {
    let failures = afterDeviceAction(NO_DEVICE_FAILURE, "MICROPHONE", false);
    failures = afterDeviceAction(failures, "CAMERA", false);
    failures = afterDeviceAction(failures, "MICROPHONE", true);
    expect(hasDeviceFailure(failures)).toBe(true);
    failures = afterDeviceAction(failures, "CAMERA", true);
    expect(hasDeviceFailure(failures)).toBe(false);
  });

  it("à l'entrée : l'appareil qui n'a pas pu être allumé est noté", () => {
    expect(deviceFailuresAtEntry({ hasMicFailed: true, hasCameraFailed: false })).toEqual({
      MICROPHONE: true,
      CAMERA: false,
    });
    const atEntry = deviceFailuresAtEntry({ hasMicFailed: false, hasCameraFailed: true });
    expect(hasDeviceFailure(afterDeviceAction(atEntry, "MICROPHONE", true))).toBe(true);
    expect(hasDeviceFailure(deviceFailuresAtEntry({ hasMicFailed: false, hasCameraFailed: false }))).toBe(
      false,
    );
  });
});
