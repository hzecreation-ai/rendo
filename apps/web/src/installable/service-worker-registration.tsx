/**
 * Inscription du service worker `/sw.js` (ticket 023 ; ADR 009) : petit script en ligne, placé dans les trois mises
 * en page racines (`(landing)`, `ar`, `(app)`), donc sur toutes les pages, y compris celles des clients (sinon, pas
 * de page « hors ligne » pour eux). Ce n'est pas le manifeste : aucune invitation à installer.
 *
 * - Après l'événement `load` : rien ne passe avant l'affichage de la page (budget de C1, CA3).
 * - `updateViaCache: "none"` : le navigateur redemande toujours `/sw.js` au serveur pour voir s'il a changé.
 * - Seulement dans le site fabriqué (`next build`), jamais en `pnpm dev` : un service worker gênerait le
 *   rechargement à chaud.
 * - Un échec d'inscription (navigateur ancien, navigation privée) est ignoré : le site marche sans.
 */
export const SERVICE_WORKER_REGISTRATION_SCRIPT =
  'if("serviceWorker"in navigator){addEventListener("load",function(){' +
  'navigator.serviceWorker.register("/sw.js",{scope:"/",updateViaCache:"none"}).catch(function(){})})}';

export function ServiceWorkerRegistration({
  isProductionBuild = process.env.NODE_ENV === "production",
}: {
  isProductionBuild?: boolean;
}) {
  if (!isProductionBuild) return null;
  return <script dangerouslySetInnerHTML={{ __html: SERVICE_WORKER_REGISTRATION_SCRIPT }} />;
}
