import type { Auth } from "./auth";
import type { GoogleSignInTarget } from "./google";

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
