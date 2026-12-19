/**
 * État des notifications **sur cet appareil** (ticket 024 ; maquette `notifications.md`, critères 1, 5 et 6) :
 * calculé par le navigateur au moment de l'affichage (le serveur ne sait pas quel appareil est en main). Règles
 * pures, sans API du navigateur : `push-browser.ts` lit les faits, ce fichier décide.
 */

/** Ce que le navigateur sait faire et où il en est. */
export interface PushDeviceFacts {
  /** `Notification`, `navigator.serviceWorker` et `PushManager` existent. */
  hasNotificationApi: boolean;
  hasServiceWorker: boolean;
  hasPushManager: boolean;
  /** iPhone ou iPad (y compris l'iPad qui se présente comme un Mac). */
  isIos: boolean;
  isAndroid: boolean;
  /** Ouvert depuis l'icône de l'écran d'accueil ou l'appli Android (affichage « standalone »). */
  isStandalone: boolean;
  /** `Notification.permission`. */
  permission: NotificationPermission;
  /** Un abonnement existe dans ce navigateur **et** le serveur le connaît pour ce compte. */
  isSubscribed: boolean;
}

/**
 * - `on` / `off` / `blocked` : activées, désactivées (ou jamais demandées), bloquées ;
 * - `iphoneInstall` : iPhone dans Safari, hors écran d'accueil (les notifications n'y marchent pas) ;
 * - `iphoneUpdate` : iPhone en écran d'accueil sans notifications (iOS plus ancien que 16.4) ;
 * - `unsupported` : navigateur sans notifications (navigateur intégré d'une appli, trop ancien).
 */
export type PushDeviceState = "on" | "off" | "blocked" | "iphoneInstall" | "iphoneUpdate" | "unsupported";

export function pushDeviceStateOf(facts: PushDeviceFacts): PushDeviceState {
  if (facts.isIos && !facts.hasPushManager) return facts.isStandalone ? "iphoneUpdate" : "iphoneInstall";
  if (!facts.hasNotificationApi || !facts.hasServiceWorker || !facts.hasPushManager) return "unsupported";
  if (facts.permission === "denied") return "blocked";
  if (facts.permission === "granted" && facts.isSubscribed) return "on";
  return "off";
}

/** Valeur de la ligne « Notifications » des Réglages (`proSettings.notifications.state.*`). */
export type PushRowState = "on" | "off" | "blocked" | "unavailable";

export function pushRowStateOf(state: PushDeviceState): PushRowState {
  if (state === "on" || state === "off" || state === "blocked") return state;
  return "unavailable";
}

/** Marche à suivre pour débloquer, selon l'appareil (`proSettings.notifications.denied.*`). */
export type DeniedSteps = "app" | "chrome" | "desktop" | "iphone";

/**
 * Appli Android (ou site installé sur Android) : paramètres de l'appli ; Chrome sur Android : l'icône à côté de
 * l'adresse ; iPhone : Réglages de l'iPhone ; sinon, ordinateur.
 */
export function deniedStepsOf(
  facts: Pick<PushDeviceFacts, "isIos" | "isAndroid" | "isStandalone">,
): DeniedSteps {
  if (facts.isIos) return "iphone";
  if (facts.isAndroid) return facts.isStandalone ? "app" : "chrome";
  return "desktop";
}

/** Ordinateur (ni téléphone Android ni iPhone) : la phrase « sur cet ordinateur et ce navigateur ». */
export function isDesktopDevice(facts: Pick<PushDeviceFacts, "isIos" | "isAndroid">): boolean {
  return !facts.isIos && !facts.isAndroid;
}

/** iPhone, iPad, ou iPad qui se présente comme un Mac (écran tactile). */
export function isIosUserAgent(userAgent: string, platform: string, maxTouchPoints: number): boolean {
  return /iPhone|iPad|iPod/.test(userAgent) || (platform === "MacIntel" && maxTouchPoints > 1);
}

export function isAndroidUserAgent(userAgent: string): boolean {
  return /Android/.test(userAgent);
}
