import { resolveBaseURL } from "../../../../auth/auth";
import { isClientGoogleLoginVisible, isGoogleLoginAvailable } from "../../../../auth/google";
import { routeAuthRequest } from "../../../../auth/google-callback-route";
import { getAuth } from "../../../../auth/server";

// Lue à chaque appel : les clés Google peuvent être posées sur l'hébergeur sans nouvelle version.
export const dynamic = "force-dynamic";

/**
 * Seule route de Better Auth ouverte au navigateur (ticket 013) : le retour de Google, `GET /api/auth/callback/google`
 * (adresse à déclarer dans le projet Google, la même pour P1 et C6). Sans les clés Google, ou pour toute autre route
 * (`email-otp/request-email-change`, `email-otp/change-email`…) : 404. Écran de départ perdu par Better Auth : P1 ou
 * C6 d'après le cookie d'origine (BUG-026).
 */
function route(request: Request): Promise<Response> {
  return routeAuthRequest(request, {
    isGoogleAvailable: isGoogleLoginAvailable(process.env),
    isClientGoogleVisible: isClientGoogleLoginVisible(process.env),
    baseURL: resolveBaseURL(process.env),
    handle: (accepted) => getAuth().handler(accepted),
  });
}

export const GET = route;
export const POST = route;
