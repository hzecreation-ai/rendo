import { describe, expect, it } from "vitest";
import {
  type PushDeviceFacts,
  deniedStepsOf,
  isAndroidUserAgent,
  isDesktopDevice,
  isIosUserAgent,
  pushDeviceStateOf,
  pushRowStateOf,
} from "./push-device-state";

// Ticket 024 (maquette, critères 1, 5 et 6) : état de l'appareil, étapes selon l'appareil.
const CHROME_DESKTOP: PushDeviceFacts = {
  hasNotificationApi: true,
  hasServiceWorker: true,
  hasPushManager: true,
  isIos: false,
  isAndroid: false,
  isStandalone: false,
  permission: "default",
  isSubscribed: false,
};

describe("état des notifications sur cet appareil", () => {
  it("jamais demandées ou pas d'abonnement : désactivées ; autorisées et abonnées : activées", () => {
    expect(pushDeviceStateOf(CHROME_DESKTOP)).toBe("off");
    expect(pushDeviceStateOf({ ...CHROME_DESKTOP, permission: "granted" })).toBe("off");
    expect(pushDeviceStateOf({ ...CHROME_DESKTOP, permission: "granted", isSubscribed: true })).toBe("on");
    // Abonnement inconnu du serveur (expiré, 404 ou 410) : l'appareil repasse à « désactivées ».
    expect(pushDeviceStateOf({ ...CHROME_DESKTOP, permission: "default", isSubscribed: true })).toBe("off");
  });

  it("refusées : bloquées", () => {
    expect(pushDeviceStateOf({ ...CHROME_DESKTOP, permission: "denied", isSubscribed: true })).toBe(
      "blocked",
    );
  });

  it("iPhone dans Safari : ajouter à l'écran d'accueil ; en écran d'accueil sans notifications : iOS trop ancien", () => {
    const iphone = { ...CHROME_DESKTOP, isIos: true, hasPushManager: false };
    expect(pushDeviceStateOf(iphone)).toBe("iphoneInstall");
    expect(pushDeviceStateOf({ ...iphone, isStandalone: true })).toBe("iphoneUpdate");
    expect(pushDeviceStateOf({ ...iphone, hasPushManager: true, isStandalone: true })).toBe("off");
  });

  it("navigateur sans notifications : pas disponibles", () => {
    expect(pushDeviceStateOf({ ...CHROME_DESKTOP, hasPushManager: false })).toBe("unsupported");
    expect(pushDeviceStateOf({ ...CHROME_DESKTOP, hasServiceWorker: false })).toBe("unsupported");
    expect(pushDeviceStateOf({ ...CHROME_DESKTOP, hasNotificationApi: false })).toBe("unsupported");
  });

  it("ligne des Réglages", () => {
    expect(pushRowStateOf("on")).toBe("on");
    expect(pushRowStateOf("blocked")).toBe("blocked");
    expect(pushRowStateOf("iphoneInstall")).toBe("unavailable");
    expect(pushRowStateOf("unsupported")).toBe("unavailable");
  });
});

describe("étapes pour débloquer", () => {
  it("appli Android, Chrome sur Android, iPhone, ordinateur", () => {
    expect(deniedStepsOf({ isIos: false, isAndroid: true, isStandalone: true })).toBe("app");
    expect(deniedStepsOf({ isIos: false, isAndroid: true, isStandalone: false })).toBe("chrome");
    expect(deniedStepsOf({ isIos: true, isAndroid: false, isStandalone: true })).toBe("iphone");
    expect(deniedStepsOf({ isIos: false, isAndroid: false, isStandalone: false })).toBe("desktop");
    expect(isDesktopDevice({ isIos: false, isAndroid: false })).toBe(true);
    expect(isDesktopDevice({ isIos: false, isAndroid: true })).toBe(false);
  });

  it("reconnaît l'iPhone, l'iPad qui se dit Mac, et Android", () => {
    expect(isIosUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)", "iPhone", 5)).toBe(true);
    expect(isIosUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "MacIntel", 5)).toBe(true);
    expect(isIosUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "MacIntel", 0)).toBe(false);
    expect(isAndroidUserAgent("Mozilla/5.0 (Linux; Android 14; Pixel 7)")).toBe(true);
    expect(isAndroidUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe(false);
  });
});
