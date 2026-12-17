/**
 * Le navigateur permet-il la visio ? (ticket 022-e, CA2 ; maquette `c5-visio.md`, critère 11). Vérifié **avant**
 * toute demande d'accès à la caméra et au micro : sinon le client accepterait une autorisation pour rien.
 *
 * Deux contrôles :
 * - par le nom du navigateur, sur le serveur comme dans la page : les navigateurs intégrés des applis Instagram et
 *   Facebook (Android et iPhone), connus pour ne pas donner la caméra ou la connexion directe aux pages ouvertes ;
 * - par les fonctions disponibles, dans la page : connexion directe (WebRTC) et accès à la caméra et au micro.
 *   C'est ce contrôle qui compte pour un navigateur inconnu.
 * WhatsApp n'est pas concerné : il ouvre les liens dans le navigateur du téléphone (Chrome, Safari).
 */

/** Marques des navigateurs intégrés connus dans leur nom (`User-Agent`). */
const IN_APP_BROWSER_MARKERS = [/\bInstagram\b/i, /\bFBAN\//, /\bFBAV\//, /\bFB_IAB\//, /\bFBIOS\b/];

/** Navigateur intégré d'une appli connue pour ne pas permettre la visio (Instagram, Facebook). */
export function isKnownInAppBrowser(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  return IN_APP_BROWSER_MARKERS.some((marker) => marker.test(userAgent));
}

/** Ce que la page sait du navigateur : seulement ce qui sert à la décision (testable sans navigateur). */
export interface BrowserVideoFeatures {
  userAgent: string;
  hasPeerConnection: boolean;
  hasGetUserMedia: boolean;
}

/** Lit les fonctions du navigateur courant (dans la page seulement). */
export function readBrowserVideoFeatures(): BrowserVideoFeatures {
  return {
    userAgent: navigator.userAgent,
    hasPeerConnection: typeof window.RTCPeerConnection === "function",
    hasGetUserMedia: typeof navigator.mediaDevices?.getUserMedia === "function",
  };
}

/** La visio peut-elle s'ouvrir dans ce navigateur ? */
export function isVideoSupported(features: BrowserVideoFeatures): boolean {
  return features.hasPeerConnection && features.hasGetUserMedia && !isKnownInAppBrowser(features.userAgent);
}
