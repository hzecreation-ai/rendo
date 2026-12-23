import type { Auth } from "./auth";
import { GOOGLE_ERROR_PARAM, type GoogleSignInTarget } from "./google";

/**
 * Premier temps de la connexion Google (ticket 013 ; décision de l'architecte du 2026-12-23) : Better Auth range
 * l'état (adresses d'arrivée, vérificateur PKCE) dans la base, pose le cookie d'état (`nextCookies` dans une action
 * serveur) et rend l'adresse de la page de Google, où l'écran redirige. Pas de `newUserCallbackURL` : un nouveau compte
 * arrive au même endroit qu'un ancien (P1 : `/pro` mène à P2 tant que la mise en route n'est pas finie).
 */
export async function startGoogleSignIn(auth: Auth, target: GoogleSignInTarget): Promise<string> {
  const { url } = await auth.api.signInSocial({
    body: {
      provider: "google",
      callbackURL: target.callbackURL,
      errorCallbackURL: target.errorCallbackURL,
      disableRedirect: true,
    },
  });
  if (!url) throw new Error("Adresse de Google absente.");
  return url;
}

/** Code ajouté à l'adresse de l'écran quand le départ vers Google n'a pas pu être préparé (base injoignable…). */
export const GOOGLE_START_FAILED = "start_failed";

/**
 * Adresse où renvoyer le navigateur après un appui sur « Continuer avec Google » (P1 au ticket 013, C6 au 027-g) : la
 * page de Google, ou l'écran de départ avec `?error=start_failed` si le départ n'a pas pu être préparé (le message
 * « la connexion n'a pas abouti » s'y affiche). Rien de personnel au journal.
 */
export async function googleSignInDestination(auth: Auth, target: GoogleSignInTarget): Promise<string> {
  try {
    return await startGoogleSignIn(auth, target);
  } catch (error) {
    console.error("Départ vers Google impossible.", {
      error: error instanceof Error ? error.name : "inconnue",
    });
    const separator = target.errorCallbackURL.includes("?") ? "&" : "?";
    return `${target.errorCallbackURL}${separator}${GOOGLE_ERROR_PARAM}=${GOOGLE_START_FAILED}`;
  }
}
