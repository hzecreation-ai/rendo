import { buildAssetLinksResponse } from "../../../installable/android-asset-links";

// Lu à chaque appel : le réglage `ANDROID_CERT_SHA256` est saisi chez l'hébergeur et peut changer sans nouvelle
// fabrication du site (ticket 025 ; ADR 009).
export const dynamic = "force-dynamic";

/** `/.well-known/assetlinks.json` : lien vérifié entre le site et l'appli Android `ma.rendo.app`. */
export function GET(): Response {
  return buildAssetLinksResponse();
}
