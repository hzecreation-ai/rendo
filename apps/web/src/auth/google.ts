import { isClientAccountVisible } from "../server/feature-flags";
import { CLIENT_LOGIN_PATH, PRO_HOME_PATH, PRO_LOGIN_PATH } from "./paths";

/**
 * Connexion par Google (ticket 013 ; ADR 005 ; décision de l'architecte du 2026-12-23, fiches 013 et 027-g).
 *
 * Tout ce qui ne dépend que de règles simples, sans Better Auth ni réseau, pour être testé seul : présence des clés,
 * seule route ouverte, refus d'une adresse non confirmée par Google, données gardées, erreur affichée à l'écran.
 * Commun à P1 (ce ticket) et à C6 (ticket 027-g) : rien n'y est propre à un écran, sinon l'adresse d'arrivée.
 */

type Environment = Readonly<Record<string, string | undefined>>;

/** Identifiants du client Google (projet Google Cloud du porteur), lus sur l'hébergeur. */
export interface GoogleCredentials {
  clientId: string;
  clientSecret: string;
}

/**
 * Vrai seulement si `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` sont tous deux non vides (CA4). Décide à la fois du
 * fournisseur dans `createAuth`, du bouton sur P1 (et sur C6 au 027-g) et de la route de retour (404 sans clés).
 */
export function isGoogleLoginAvailable(env: Environment): boolean {
  return readGoogleCredentials(env) !== null;
}

/**
 * Bloc « Continuer avec Google » de C6 (ticket 027-g, CA2) : seulement avec les clés Google **et** le compte client
 * ouvert (`CLIENT_ACCOUNT_VISIBLE`). Sinon C6 reste comme au ticket 027-d, et son action répond « introuvable ».
 */
export function isClientGoogleLoginVisible(env: Environment): boolean {
  return isGoogleLoginAvailable(env) && isClientAccountVisible(env);
}

/** Les deux clés de Google, ou `null` si l'une manque (espaces autour retirés : un copier-coller en ajoute). */
export function readGoogleCredentials(env: Environment): GoogleCredentials | null {
  const clientId = env.GOOGLE_CLIENT_ID?.trim() ?? "";
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

/**
 * Adresse de retour de Google, à déclarer dans le projet Google (« Authorized redirect URIs ») : `<site>` suivi de ce
 * chemin, la même pour P1 et C6. C'est la **seule** route de Better Auth ouverte au navigateur.
 */
export const GOOGLE_CALLBACK_PATH = "/api/auth/callback/google";

/**
 * La requête est-elle le retour de Google (`GET /api/auth/callback/google`) ? Toute autre route de Better Auth reste
 * fermée (404), en particulier `email-otp/request-email-change` et `email-otp/change-email` : elles contourneraient
 * nos compteurs (note de reprise du ticket 027-e).
 */
export function isGoogleCallbackRequest(method: string, pathname: string): boolean {
  return method.toUpperCase() === "GET" && pathname.replace(/\/+$/, "") === GOOGLE_CALLBACK_PATH;
}

/** Adresses calculées côté serveur par l'écran qui lance Google (P1 au ticket 013, C6 au 027-g). */
export interface GoogleSignInTarget {
  /** Où arriver une fois connecté (chemin du site, jamais une adresse venue du navigateur sans contrôle). */
  callbackURL: string;
  /** L'écran de départ, où Better Auth ajoute `?error=…` après un refus, une annulation ou un échec. */
  errorCallbackURL: string;
}

/** Code d'erreur rendu par `validateUserInfo` pour une adresse que Google ne dit pas confirmée. */
export const GOOGLE_EMAIL_UNVERIFIED_CODE = "google_email_unverified";

/** Ce que Better Auth passe à `user.validateUserInfo` (la partie qu'on lit). */
export interface UserInfoValidation {
  user: { emailVerified?: unknown };
  source: { method: string };
}

/**
 * Crochet `user.validateUserInfo` (fiche 013, décision du PO du 2026-12-23 ; ADR 005, complément 2, point 1) : une
 * adresse que Google ne dit pas confirmée (`email_verified` faux) n'ouvre ni ne crée aucun compte. Seulement pour une
 * connexion par un fournisseur (`source.method === "oauth"`) : les comptes créés par code e-mail ou par WhatsApp
 * (adresse provisoire `.invalid`, non confirmée) passent aussi par ce crochet et ne doivent pas être bloqués.
 */
export function rejectUnverifiedOAuthEmail({
  user,
  source,
}: UserInfoValidation): { error: string } | undefined {
  if (source.method !== "oauth") return undefined;
  return user.emailVerified === true ? undefined : { error: GOOGLE_EMAIL_UNVERIFIED_CODE };
}

/**
 * Le nom donné par Google est-il gardé ? Seulement si la connexion a été lancée depuis l'espace du professionnel
 * (`callbackURL` dans `/pro`, P1) : P2 le préremplit. Depuis C6 (027-g), le compte est créé sans nom, comme un compte
 * créé par WhatsApp : le nom ne sert à rien côté client (loi 09-08 : on ne garde que ce qui sert). Hors d'un retour
 * de Google (`callbackURL` absent), rien ne change.
 */
export function keepsProviderName(callbackURL: string | null | undefined): boolean {
  if (callbackURL == null) return true;
  let pathname: string;
  try {
    pathname = new URL(callbackURL, "http://rendo.invalid").pathname;
  } catch {
    return false;
  }
  return pathname === PRO_HOME_PATH || pathname.startsWith(`${PRO_HOME_PATH}/`);
}

/**
 * Jetons Google jamais gardés (décision de l'architecte du 2026-12-23) : Rendo n'appelle aucune API de Google après la
 * connexion, et l'`idToken` contient le nom, l'adresse et la photo. Appliqué à la création et à chaque mise à jour
 * d'une ligne `Account`.
 */
export function withoutProviderTokens<T extends object>(account: T): T {
  return { ...account, accessToken: null, refreshToken: null, idToken: null };
}

/** Message à montrer après un retour de Google en erreur (`?error=` posé par Better Auth sur l'écran de départ). */
export type GoogleLoginError = "unverified" | "deletionInProgress" | "cancelled";

/**
 * Traduit le paramètre `error` de l'écran en message (jamais le code brut à l'écran) : adresse non confirmée,
 * compte en cours de suppression (crochet de session du ticket 036), sinon « la connexion n'a pas abouti » (refus ou
 * annulation chez Google, état perdu, compte non relié…). Sans paramètre : rien.
 */
export function googleLoginErrorOf(value: unknown, deletionInProgressCode: string): GoogleLoginError | null {
  const code = Array.isArray(value) ? value[0] : value;
  if (typeof code !== "string" || code === "") return null;
  if (code === GOOGLE_EMAIL_UNVERIFIED_CODE) return "unverified";
  if (code === deletionInProgressCode) return "deletionInProgress";
  return "cancelled";
}

/** Paramètre de l'adresse posé par Better Auth sur l'écran de départ après un échec (`errorCallbackURL`). */
export const GOOGLE_ERROR_PARAM = "error";

/**
 * Cookie d'origine de la connexion Google (BUG-026 ; décision de l'architecte du 2026-12-23) : l'écran de départ,
 * `pro` (P1) ou `client` (C6), posé par l'action « Continuer avec Google » et relu par la route de retour **seulement**
 * quand Better Auth n'a plus l'état (ligne consommée ou effacée, `state` absent). Aucune donnée personnelle, jamais une
 * adresse. Nom `rdv_…` comme les autres cookies du produit (`rendo.*` est réservé à Better Auth). Cité dans la page
 * « confidentialité » (`privacy.section.cookies.6`).
 */
export const GOOGLE_ORIGIN_COOKIE = "rdv_google_origin";

/** Écran de départ d'une connexion Google : liste fermée. */
export type GoogleOrigin = "pro" | "client";

/** Une heure : plus que la ligne d'état de Better Auth (10 min), sinon il disparaîtrait justement dans le cas à corriger. */
export const GOOGLE_ORIGIN_COOKIE_MAX_AGE_S = 60 * 60;

/**
 * Options du cookie d'origine (une seule fonction pour la pose et l'effacement). Envoyé seulement au retour de Google
 * (`Path`), `SameSite=Lax` (le retour de Google est une navigation venue d'un autre site : `Strict` ne l'enverrait
 * pas), `Secure` quand l'adresse publique est en HTTPS (même règle que `agendaViewCookieOptions`, pas `NODE_ENV`).
 */
export function googleOriginCookieOptions(isSecure: boolean) {
  return {
    path: GOOGLE_CALLBACK_PATH,
    maxAge: GOOGLE_ORIGIN_COOKIE_MAX_AGE_S,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isSecure,
  };
}

/** Valeur brute du cookie d'origine → `pro`, `client`, ou `null` (absente, vide, encodée, autre : origine inconnue). */
export function parseGoogleOrigin(value: unknown): GoogleOrigin | null {
  return value === "pro" || value === "client" ? value : null;
}

/** En-tête `Set-Cookie` qui efface le cookie d'origine (même nom, même `Path`), posé à chaque retour de Google. */
export function clearGoogleOriginCookieHeader(isSecure: boolean): string {
  const { path } = googleOriginCookieOptions(isSecure);
  const attributes = [`${GOOGLE_ORIGIN_COOKIE}=`, `Path=${path}`, "Max-Age=0", "HttpOnly", "SameSite=Lax"];
  if (isSecure) attributes.push("Secure");
  return attributes.join("; ");
}

/** Valeur brute du cookie d'origine dans l'en-tête `Cookie` d'une requête (la première), sans la décoder. */
export function googleOriginCookieValue(cookieHeader: string | null): string | null {
  for (const part of (cookieHeader ?? "").split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() === GOOGLE_ORIGIN_COOKIE) return part.slice(separator + 1).trim();
  }
  return null;
}

/** Paramètre repère de l'adresse `onAPIError.errorURL` : la route de retour sait alors que l'écran de départ est perdu. */
export const GOOGLE_UNKNOWN_ORIGIN_PARAM = "origine";
export const GOOGLE_UNKNOWN_ORIGIN_VALUE = "inconnue";

/**
 * Adresse repère donnée à Better Auth (`onAPIError.errorURL`) : P1 avec `?origine=inconnue`. Better Auth n'y renvoie
 * que quand il ne connaît plus l'écran de départ ; la route de retour la réécrit (P1 ou C6 selon le cookie d'origine).
 * Si la réécriture ne s'appliquait pas, le navigateur arriverait sur P1 avec le message d'échec, comme avant BUG-026
 * (P1 ignore `origine`) : le repli est sûr.
 */
export function googleUnknownOriginErrorURL(baseURL: string): string {
  return `${baseURL}${PRO_LOGIN_PATH}?${GOOGLE_UNKNOWN_ORIGIN_PARAM}=${GOOGLE_UNKNOWN_ORIGIN_VALUE}`;
}

/** Code d'erreur gardé tel quel s'il a cette forme ; sinon remplacé (l'écran le montre de toute façon comme un échec). */
const GOOGLE_ERROR_CODE_PATTERN = /^[a-z0-9_]{1,64}$/;
const GOOGLE_FALLBACK_ERROR_CODE = "state_mismatch";

/**
 * Écran où renvoyer un retour de Google tombé sur l'adresse repère (`location`, telle que rendue par Better Auth) :
 * `null` si ce n'est pas l'adresse repère exacte (même origine que le site, chemin de P1, `origine=inconnue`), et
 * alors rien ne change. Sinon C6 pour l'origine `client` quand la connexion Google du client est encore ouverte, P1
 * dans tous les autres cas ; le repère est retiré, `retour` n'est jamais rendu (aucune adresse gardée).
 */
export function rewriteUnknownOriginLocation(
  location: string,
  {
    baseURL,
    origin,
    isClientGoogleVisible,
  }: { baseURL: string; origin: GoogleOrigin | null; isClientGoogleVisible: boolean },
): string | null {
  let url: URL;
  let site: URL;
  try {
    site = new URL(baseURL);
    url = new URL(location, site);
  } catch {
    return null;
  }
  if (
    url.origin !== site.origin ||
    url.pathname !== PRO_LOGIN_PATH ||
    url.searchParams.get(GOOGLE_UNKNOWN_ORIGIN_PARAM) !== GOOGLE_UNKNOWN_ORIGIN_VALUE
  ) {
    return null;
  }
  const error = url.searchParams.get(GOOGLE_ERROR_PARAM) ?? "";
  const code = GOOGLE_ERROR_CODE_PATTERN.test(error) ? error : GOOGLE_FALLBACK_ERROR_CODE;
  const screen = origin === "client" && isClientGoogleVisible ? CLIENT_LOGIN_PATH : PRO_LOGIN_PATH;
  return `${screen}?${GOOGLE_ERROR_PARAM}=${code}`;
}
