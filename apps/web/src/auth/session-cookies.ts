import { cookies } from "next/headers";
import { isAuthCookieName, resolveBaseURL } from "./auth";

/**
 * Efface les cookies de connexion du navigateur (`rendo.…`), quand les sessions viennent d'être supprimées en base :
 * suppression du compte du professionnel (ticket 036) ou du client (ticket 027-c). Mêmes attributs qu'à la pose, pour
 * que le navigateur remplace bien le cookie.
 */
export async function clearAuthCookies(): Promise<void> {
  const store = await cookies();
  const isSecure = resolveBaseURL(process.env).startsWith("https://");
  for (const { name } of store.getAll()) {
    if (!isAuthCookieName(name)) continue;
    store.set(name, "", {
      path: "/",
      maxAge: 0,
      httpOnly: true,
      sameSite: "lax",
      secure: isSecure || name.startsWith("__Secure-"),
    });
  }
}
