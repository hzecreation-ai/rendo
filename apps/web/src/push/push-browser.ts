import { type PushDeviceFacts, isAndroidUserAgent, isIosUserAgent } from "./push-device-state";
import { PUSH_BADGE_URL, PUSH_ICON_URL } from "./push-icons";

/**
 * Accès aux API du navigateur pour les notifications (ticket 024), côté écran seulement. Aucune donnée n'est gardée
 * par le site sur l'appareil : l'abonnement est tenu par le navigateur lui-même (architecture, partie 5.3).
 *
 * `Notification.requestPermission()` n'est appelé que par `subscribeThisDevice`, lancé par l'appui sur « Activer
 * les notifications » : jamais au chargement d'une page (CA2).
 */

/** Service worker du site (ticket 023), qui porte aussi l'affichage des notifications. */
const SERVICE_WORKER_URL = "/sw.js";
const SERVICE_WORKER_SCOPE = "/";
/** Attente au plus du service worker actif, avant d'abandonner l'activation. */
const SERVICE_WORKER_READY_TIMEOUT_MS = 15_000;

/** Étiquette de la notification d'essai (une seule à la fois sur l'écran). */
const TEST_NOTIFICATION_TAG = "rendo-essai";

/** Faits sur l'appareil, sans l'abonnement ni l'avis du serveur. */
export function readDeviceBasics(): Omit<PushDeviceFacts, "isSubscribed"> {
  const hasNotificationApi = typeof Notification !== "undefined";
  const standaloneNavigator = navigator as Navigator & { standalone?: boolean };
  return {
    hasNotificationApi,
    hasServiceWorker: "serviceWorker" in navigator,
    hasPushManager: typeof PushManager !== "undefined",
    isIos: isIosUserAgent(navigator.userAgent, navigator.platform, navigator.maxTouchPoints),
    isAndroid: isAndroidUserAgent(navigator.userAgent),
    isStandalone:
      window.matchMedia("(display-mode: standalone)").matches || standaloneNavigator.standalone === true,
    permission: hasNotificationApi ? Notification.permission : "default",
  };
}

/** Abonnement de ce navigateur au site, s'il existe (sans rien inscrire). */
export async function readCurrentSubscription(): Promise<PushSubscription | null> {
  if (!("serviceWorker" in navigator) || typeof PushManager === "undefined") return null;
  // Sans autorisation, aucun abonnement ne peut servir : on ne demande rien au service worker. Évite aussi
  // `getRegistration()` sur chaque page des Réglages : dans le WebKit des tests, cet appel, fait pendant que le
  // service worker prend la main, bloquait la page (CI de la PR #91).
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return null;
  const registration = await navigator.serviceWorker.getRegistration(SERVICE_WORKER_SCOPE);
  return (await registration?.pushManager.getSubscription()) ?? null;
}

/** Inscrit le service worker du site (déjà fait d'habitude après le chargement) et attend qu'il soit actif. */
async function readyServiceWorker(): Promise<ServiceWorkerRegistration> {
  await navigator.serviceWorker.register(SERVICE_WORKER_URL, {
    scope: SERVICE_WORKER_SCOPE,
    updateViaCache: "none",
  });
  return await Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("service worker indisponible")), SERVICE_WORKER_READY_TIMEOUT_MS),
    ),
  ]);
}

function base64UrlToBytes(text: string): Uint8Array<ArrayBuffer> {
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

/**
 * Suite de l'appui sur « Activer » : la question du navigateur, puis l'abonnement. Rend la réponse à la question
 * et, si elle est « oui », l'abonnement (nouveau : un ancien abonnement, peut-être fait avec d'autres clés, est
 * d'abord retiré).
 */
export async function subscribeThisDevice(
  publicKey: string,
): Promise<{ permission: NotificationPermission; subscription: PushSubscription | null }> {
  // Premier appel du gestionnaire de l'appui : Safari n'accepte la question que pendant le geste.
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return { permission, subscription: null };
  const registration = await readyServiceWorker();
  await (await registration.pushManager.getSubscription())?.unsubscribe();
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: base64UrlToBytes(publicKey),
  });
  return { permission, subscription };
}

/** Notification d'essai, affichée par le téléphone lui-même, sans passer par le serveur. Vrai si elle est partie. */
export async function showTestNotification(text: {
  title: string;
  body: string;
  lang: string;
}): Promise<boolean> {
  try {
    const registration = await navigator.serviceWorker.ready;
    await registration.showNotification(text.title, {
      body: text.body,
      tag: TEST_NOTIFICATION_TAG,
      icon: PUSH_ICON_URL,
      badge: PUSH_BADGE_URL,
      lang: text.lang,
      dir: text.lang === "ar" ? "rtl" : "ltr",
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Suit les changements d'autorisation (`permissions.query`, quand le navigateur le permet) **et** le retour sur
 * l'écran (`visibilitychange`, car le premier n'est pas fiable partout). Rend la fonction qui arrête le suivi.
 */
export function watchPermission(onChange: () => void): () => void {
  let status: PermissionStatus | null = null;
  let isStopped = false;
  const onVisibility = () => {
    if (document.visibilityState === "visible") onChange();
  };
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("focus", onChange);
  navigator.permissions
    ?.query({ name: "notifications" })
    .then((result) => {
      if (isStopped) return;
      status = result;
      status.addEventListener("change", onChange);
    })
    .catch(() => undefined);
  return () => {
    isStopped = true;
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("focus", onChange);
    status?.removeEventListener("change", onChange);
  };
}
