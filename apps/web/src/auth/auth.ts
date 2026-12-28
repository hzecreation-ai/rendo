import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import {
  type DbClient,
  isAccountDeletionRequested,
  syncClientAccountLinks,
  verificationIdentifierHasher,
} from "@rdv/db";
import {
  CLIENT_ACCOUNT_EMAIL_DOMAIN,
  LOGIN_CODE_LENGTH,
  LOGIN_CODE_MAX_ATTEMPTS,
  LOGIN_CODE_VALIDITY_MIN,
  normalizeEmailAddress,
  parseClientPhone,
} from "@rdv/domain";
import { betterAuth } from "better-auth";
import { APIError, getOAuthState } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins/email-otp";
import { phoneNumber } from "better-auth/plugins/phone-number";
import { twoFactor } from "better-auth/plugins/two-factor";
import { safeAuthHandler, writeAuthJournal } from "./auth-journal";
import {
  type GoogleCredentials,
  googleUnknownOriginErrorURL,
  keepsProviderName,
  rejectUnverifiedOAuthEmail,
  withoutProviderTokens,
} from "./google";

/**
 * Connexion (ADR 005 ; ticket 008, CA1) : Better Auth, tables dans notre base (adaptateur Prisma),
 * code à 6 chiffres reçu par e-mail, valable 5 minutes, 3 essais.
 *
 * Une seule route `/api/auth/…` est ouverte : le retour de Google (ticket 013, `app/api/auth/[...all]/route.ts`),
 * et seulement quand les clés Google sont posées. Ailleurs, les écrans appellent Better Auth depuis leurs actions
 * serveur (`auth.api.…`), qui passent par notre limitation de débit.
 */

const DAY_S = 24 * 60 * 60;

/** Session de 60 jours glissants : prolongée d'autant si le professionnel revient (au plus une fois par jour). */
export const SESSION_EXPIRES_IN_S = 60 * DAY_S;
export const SESSION_UPDATE_AGE_S = DAY_S;

/** Préfixe des cookies de connexion (`rendo.session_token`, ou `__Secure-rendo.session_token` en HTTPS). */
export const AUTH_COOKIE_PREFIX = "rendo";

/** Vrai pour un cookie de connexion de Better Auth (`rendo.…` ou `__Secure-rendo.…`), à effacer après une suppression. */
export function isAuthCookieName(name: string): boolean {
  return name.startsWith(`${AUTH_COOKIE_PREFIX}.`) || name.startsWith(`__Secure-${AUTH_COOKIE_PREFIX}.`);
}

export interface AuthSettings {
  db: DbClient;
  /** Adresse publique du site (`https://…` en recette et en production). */
  baseURL: string;
  secret: string | undefined;
  /** Envoi du code quand Better Auth le demande lui-même (voir `sendVerificationOTP` ci-dessous). */
  sendLoginCode: (email: string, code: string) => Promise<void>;
  /** Client Google (ticket 013) : sans lui, aucun fournisseur Google (`isGoogleLoginAvailable`). */
  google?: GoogleCredentials | null;
}

/**
 * Cookies `Secure` partout, sauf sur un poste local servi en HTTP (`http://localhost`, tests de bout en bout) :
 * un navigateur y refuserait un cookie `Secure`.
 */
export function shouldUseSecureCookies(baseURL: string): boolean {
  const { protocol, hostname } = new URL(baseURL);
  const isLocalHttp = protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
  return !isLocalHttp;
}

/**
 * Code d'erreur rendu par Better Auth quand la suppression du compte est en cours (ticket 036, CA3) : la preuve de
 * l'adresse (code e-mail ou Google) est faite, mais aucune session n'est créée.
 */
export const DELETION_IN_PROGRESS_CODE = "ACCOUNT_DELETION_IN_PROGRESS";

/**
 * Adresse provisoire d'un compte créé par son numéro WhatsApp (ticket 027-a, décision de l'architecte du 2026-12-15) :
 * `u-<uuid>@rendo.invalid`. Aucun numéro dedans, et aucun e-mail n'y part jamais (`isUndeliverableEmailAddress`).
 */
export function temporaryAccountEmail(): string {
  return `u-${randomUUID()}@${CLIENT_ACCOUNT_EMAIL_DOMAIN}`;
}

type CodeCapture = AsyncLocalStorage<{ code?: string }>;

/**
 * Les deux contextes ci-dessous sont communs à tout le processus, comme l'instance de `getAuth` : le relais (`proxy.ts`)
 * et les pages ont chacun leur copie de ce module. Sinon, l'instance créée par le relais remettrait le code à une copie
 * que la page ne lit pas, et aucun code ne partirait plus jusqu'au redémarrage.
 */
const globalForCapture = globalThis as typeof globalThis & {
  rdvPhoneCodeCapture?: CodeCapture;
  rdvEmailChangeCodeCapture?: CodeCapture;
};

/**
 * Le plugin « numéro de téléphone » remet le code à `sendOTP` ; l'écran l'envoie ensuite lui-même par WhatsApp
 * (comme P1 pour l'e-mail), pour en connaître le résultat (numéro sans WhatsApp…) et le compter. Le code passe par ce
 * contexte propre à l'appel : `issuePhoneLoginCode` seule le reçoit.
 */
const phoneCodeCapture = (globalForCapture.rdvPhoneCodeCapture ??= new AsyncLocalStorage());

/**
 * Crée un nouveau code de connexion pour ce numéro (E.164) et le rend, **sans l'envoyer**. L'ancien code de ce numéro
 * est effacé : il ne passe plus, et les essais repartent à zéro (test d'intégration, ticket 027-a).
 */
export async function issuePhoneLoginCode(auth: Auth, phoneE164: string): Promise<string> {
  const holder: { code?: string } = {};
  await phoneCodeCapture.run(holder, () => auth.api.sendPhoneNumberOTP({ body: { phoneNumber: phoneE164 } }));
  if (!holder.code) throw new Error("Le code de connexion n'a pas été créé.");
  return holder.code;
}

/**
 * Code d'ajout d'une adresse (ticket 027-e, `attachProvenEmail`) : le plugin « code par e-mail » remet le code de
 * `requestEmailChange` à `sendVerificationOTP` ; l'écran l'envoie ensuite lui-même, pour savoir si l'envoi a réussi
 * (Better Auth avalerait l'erreur). Le code passe par ce contexte propre à l'appel : `issueEmailChangeCode` seule le
 * reçoit.
 */
const emailChangeCodeCapture = (globalForCapture.rdvEmailChangeCodeCapture ??= new AsyncLocalStorage());

/**
 * Crée le code qui prouvera `newEmail` (déjà en minuscules) pour la personne connectée (`requestHeaders` porte son
 * cookie), et le rend **sans l'envoyer**. Le code précédent pour cette adresse est effacé. Rend `null` quand Better
 * Auth n'a pas créé de code : l'adresse appartient déjà à un compte (il répond « succès » sans rien créer).
 */
export async function issueEmailChangeCode(
  auth: Auth,
  newEmail: string,
  requestHeaders: Headers,
): Promise<string | null> {
  const holder: { code?: string } = {};
  await emailChangeCodeCapture.run(holder, () =>
    auth.api.requestEmailChangeEmailOTP({ body: { newEmail }, headers: requestHeaders }),
  );
  return holder.code ?? null;
}

/**
 * Rattachement des fiches `Client` au numéro prouvé du compte (ticket 027-a, CA3 ; `syncClientAccountLinks`). Ne
 * bloque jamais la connexion : un échec est écrit au journal (sans numéro) et rattrapé à la session suivante.
 */
async function syncLinksQuietly(db: DbClient, userId: string): Promise<void> {
  try {
    await syncClientAccountLinks(db, userId);
  } catch (error) {
    console.error("Rattachement des fiches client impossible (rattrapé à la prochaine session).", {
      error: error instanceof Error ? error.name : "inconnue",
    });
  }
}

/**
 * Adresse d'arrivée choisie par l'écran qui a lancé la connexion Google (`callbackURL` de l'état signé), pendant le
 * retour de Google ; `null` hors de ce retour (code e-mail, WhatsApp…). Ne lève jamais d'erreur.
 */
async function currentOAuthCallbackURL(): Promise<string | null> {
  try {
    return (await getOAuthState())?.callbackURL ?? null;
  } catch {
    // Hors d'une requête de Better Auth (aucun état de requête) : pas un retour de Google.
    return null;
  }
}

/**
 * Données d'un compte à sa création (ticket 013) : adresse remise en forme (ticket 009) ; jamais la photo du profil
 * Google (le produit ne l'affiche nulle part) ; nom vide si la connexion Google part d'ailleurs que de l'espace du
 * professionnel (préparation du 027-g : C6 ne garde pas le nom). Hors d'un retour de Google, le nom reste.
 */
export function newUserData<T extends object>(user: T, oauthCallbackURL: string | null): T {
  const data = { ...withNormalizedEmail(user), image: null };
  return keepsProviderName(oauthCallbackURL) ? data : { ...data, name: "" };
}

/** Les données d'un compte, avec l'adresse remise en forme (`normalizeEmailAddress`) si elle est donnée. */
export function withNormalizedEmail<T extends object>(user: T): T {
  const email = (user as { email?: unknown }).email;
  return typeof email === "string" ? { ...user, email: normalizeEmailAddress(email) } : user;
}

/**
 * Second facteur de l'administration (ticket 059-g ; ADR 010, partie 4). Constaté dans Better Auth 1.7.30 : le plugin
 * n'agit que sur les connexions par mot de passe, que Rendo n'a pas ; aucune connexion ne change donc, même celle du
 * compte administrateur. Pour une personne déjà connectée, il ne compte pas les échecs et n'empêche pas de réutiliser
 * un code encore valable : `admin/second-factor-flow.ts` fait les deux, et reste le **seul** appelant de ce plugin.
 */
const adminSecondFactor = () => twoFactor({ allowPasswordless: true });

/** Adresses du plugin « double vérification », toutes fermées au navigateur. */
export function secondFactorPaths(): string[] {
  return Object.values(adminSecondFactor().endpoints).flatMap(({ path }) => (path ? [path] : []));
}

export function createAuth(settings: AuthSettings) {
  const phoneIdentifierHasher = verificationIdentifierHasher({
    BETTER_AUTH_SECRET: settings.secret,
    NODE_ENV: process.env.NODE_ENV,
  });
  const auth = betterAuth({
    appName: "Rendo",
    baseURL: settings.baseURL,
    secret: settings.secret,
    database: prismaAdapter(settings.db, { provider: "postgresql" }),
    emailAndPassword: { enabled: false },
    // Ticket 013 (CA1) : Google, portée par défaut de Better Auth (`email profile openid` : nom et adresse, jamais le
    // numéro). Absent sans les deux clés : bouton caché, route de retour introuvable (CA4). Réglages de liaison par
    // défaut, à garder (décision de l'architecte du 2026-12-23) : Google hors de `trustedProviders`,
    // `requireLocalEmailVerified` vrai, `overrideUserInfoOnSignIn` et `updateUserInfoOnLink` faux : la même adresse
    // prouvée ouvre le même compte, et le nom saisi sur P2 n'est jamais remplacé.
    socialProviders: settings.google
      ? { google: { clientId: settings.google.clientId, clientSecret: settings.google.clientSecret } }
      : {},
    // Adresse non confirmée par Google : refusée, aucun compte créé ni relié (fiche 013, décision du PO du 2026-12-23).
    user: { validateUserInfo: (data) => rejectUnverifiedOAuthEmail(data) },
    // Retour de Google qu'on ne sait rattacher à aucun écran (ligne d'état consommée ou effacée) : adresse repère de P1,
    // réécrite par la route de retour en P1 ou C6 d'après le cookie d'origine (BUG-026) ; P1 avec le message d'échec,
    // à défaut, plutôt que la page d'erreur de Better Auth, fermée (route unique du ticket 013).
    // `throw` : une erreur non rattrapée ressort dans `safeAuthHandler`, au lieu d'être écrite en entier (BUG-043).
    onAPIError: { errorURL: googleUnknownOriginErrorURL(settings.baseURL), throw: true },
    // Jamais l'objet d'erreur ni un message libre au journal : type et codes seulement (BUG-043).
    logger: { log: writeAuthJournal },
    session: { expiresIn: SESSION_EXPIRES_IN_S, updateAge: SESSION_UPDATE_AGE_S },
    // Limitation de débit de Better Auth coupée : la nôtre (base de données, par adresse e-mail et par adresse
    // IP) est appliquée par les actions de P1 (ticket 008, CA6).
    rateLimit: { enabled: false },
    telemetry: { enabled: false },
    // Ticket 059-g, CA8 : la route unique (`routeAuthRequest`) refuse déjà ces adresses ; Better Auth aussi, au cas où
    // une autre route s'ouvrirait un jour. Les appels du serveur (`auth.api.…`) ne sont pas concernés.
    disabledPaths: secondFactorPaths(),
    // ADR 005, complément 3 (ticket 027-a) : les identifiants qui portent un numéro sont rangés sous une empreinte ;
    // les autres (code e-mail de P1) restent en clair (point 1 de l'ADR).
    verification: {
      storeIdentifier: {
        default: "plain",
        overrides: {
          "phone-number-otp-": phoneIdentifierHasher,
          "phone-number-reset-": phoneIdentifierHasher,
        },
      },
    },
    // Adresse toujours en minuscules sans espaces autour, quel que soit le chemin (code e-mail, Google, changement
    // d'adresse) : une adresse = un compte (ADR 005, complément 2, point 3 ; contrainte `CHECK` de la base).
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({ data: newUserData(user, await currentOAuthCallbackURL()) }),
          // Ticket 027-a, CA3 : compte créé par un code WhatsApp → ses fiches `Client` lui sont reliées.
          after: async (user) => syncLinksQuietly(settings.db, user.id),
        },
        update: {
          before: async (user) => ({ data: withNormalizedEmail(user) }),
          // Numéro prouvé, changé ou retiré : liens remis en accord (fiches de l'ancien numéro détachées).
          after: async (user) => syncLinksQuietly(settings.db, user.id),
        },
      },
      // Ticket 013 : jetons de Google jamais gardés, ni à la création ni à la connexion suivante.
      account: {
        create: { before: async (account) => ({ data: withoutProviderTokens(account) }) },
        update: { before: async (account) => ({ data: withoutProviderTokens(account) }) },
      },
      // Ticket 036, CA3 : aucune session pour un compte en cours de suppression, quel que soit le chemin (code
      // e-mail, Google, plus tard WhatsApp). Le crochet passe après la vérification du code : un inconnu qui tape
      // l'adresse n'apprend pas que le compte existe (décision du PO du 2026-12-18).
      session: {
        create: {
          before: async (session) => {
            if (await isAccountDeletionRequested(settings.db, session.userId)) {
              throw new APIError("FORBIDDEN", {
                code: DELETION_IN_PROGRESS_CODE,
                message: "Compte en cours de suppression.",
              });
            }
            // Ni adresse IP ni navigateur gardés (page « confidentialité », ticket 037 ; décision de l'architecte du
            // 2026-12-19) : aucun code ne les lit.
            return { data: { ...session, ipAddress: null, userAgent: null } };
          },
          // Ticket 027-a (avis de l'architecte du 2026-12-19, partie 8) : à chaque nouvelle session, même
          // rattachement idempotent, qui rattrape une fiche créée pendant la preuve du numéro.
          after: async (session) => syncLinksQuietly(settings.db, session.userId),
        },
      },
    },
    advanced: {
      // Identifiants UUID créés par la base (`@default(uuid())`, schéma du ticket 002).
      database: { generateId: false },
      cookiePrefix: AUTH_COOKIE_PREFIX,
      useSecureCookies: shouldUseSecureCookies(settings.baseURL),
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax" },
      // Ticket 037 : l'adresse IP n'est jamais lue par Better Auth (sa limitation de débit est déjà coupée ; la nôtre,
      // `server/rate-limit.ts`, ne garde qu'une empreinte de courte durée).
      ipAddress: { disableIpTracking: true },
    },
    plugins: [
      emailOTP({
        otpLength: LOGIN_CODE_LENGTH,
        expiresIn: LOGIN_CODE_VALIDITY_MIN * 60,
        allowedAttempts: LOGIN_CODE_MAX_ATTEMPTS,
        // Seule une empreinte du code est gardée en base.
        storeOTP: "hashed",
        // Appelé seulement si Better Auth envoie lui-même un code ; P1 crée le code puis l'envoie elle-même. Le code
        // d'ajout d'une adresse (027-e) ne part jamais d'ici : il est rendu à `issueEmailChangeCode`.
        sendVerificationOTP: async ({ email, otp, type }) => {
          if (type === "change-email") {
            const holder = emailChangeCodeCapture.getStore();
            if (!holder) throw new Error("Code d'ajout d'adresse demandé hors d'un écran de Rendo.");
            holder.code = otp;
            return;
          }
          await settings.sendLoginCode(email, otp);
        },
        // Ticket 027-e (ADR 005, complément 2, point 5) : un compte créé par WhatsApp ajoute son adresse, prouvée par
        // un code envoyé à cette adresse. Son adresse actuelle est provisoire (`.invalid`) : rien à prouver dessus.
        changeEmail: { enabled: true, verifyCurrentEmail: false },
      }),
      // Ticket 027-a, CA1 : connexion par un code reçu sur WhatsApp (6 chiffres, 5 minutes, 3 essais). Le compte est
      // créé à la vérification du code (adresse provisoire en `.invalid`, nom vide). Le code est gardé en clair
      // le temps de sa validité : le plugin n'offre pas l'empreinte (point d'attention de la fiche).
      phoneNumber({
        otpLength: LOGIN_CODE_LENGTH,
        expiresIn: LOGIN_CODE_VALIDITY_MIN * 60,
        allowedAttempts: LOGIN_CODE_MAX_ATTEMPTS,
        // Défense en profondeur : seul un numéro déjà mis au format international par nos écrans est accepté.
        phoneNumberValidator: (value) => {
          const parsed = parseClientPhone(value);
          return parsed.ok && parsed.e164 === value;
        },
        sendOTP: ({ code }) => {
          const holder = phoneCodeCapture.getStore();
          if (!holder) throw new Error("Code de connexion demandé hors d'un écran de Rendo.");
          holder.code = code;
        },
        signUpOnVerification: {
          getTempEmail: () => temporaryAccountEmail(),
          getTempName: () => "",
        },
      }),
      adminSecondFactor(),
      // Pose les cookies de session depuis les actions serveur de Next.js ; doit rester le dernier.
      nextCookies(),
    ],
  });
  const handler = safeAuthHandler(auth.handler);
  return { ...auth, handler, fetch: handler };
}

export type Auth = ReturnType<typeof createAuth>;

/** Adresse publique du site : `BETTER_AUTH_URL`, sinon celle donnée par Render, sinon le poste local. */
export function resolveBaseURL(env: Record<string, string | undefined>): string {
  return env.BETTER_AUTH_URL || env.RENDER_EXTERNAL_URL || "http://localhost:3000";
}
