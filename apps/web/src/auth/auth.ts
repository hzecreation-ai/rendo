import type { DbClient } from "@rdv/db";
import {
  LOGIN_CODE_LENGTH,
  LOGIN_CODE_MAX_ATTEMPTS,
  LOGIN_CODE_VALIDITY_MIN,
  normalizeEmailAddress,
} from "@rdv/domain";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins/email-otp";

/**
 * Connexion (ADR 005 ; ticket 008, CA1) : Better Auth, tables dans notre base (adaptateur Prisma),
 * code à 6 chiffres reçu par e-mail, valable 5 minutes, 3 essais.
 *
 * Aucune route `/api/auth/…` n'est ouverte : l'écran P1 appelle Better Auth depuis ses actions serveur
 * (`auth.api.…`), qui passent par notre limitation de débit. Le ticket 013 (Google) ouvrira la route du retour
 * de Google, en gardant fermées les autres.
 */

const DAY_S = 24 * 60 * 60;

/** Session de 60 jours glissants : prolongée d'autant si le professionnel revient (au plus une fois par jour). */
export const SESSION_EXPIRES_IN_S = 60 * DAY_S;
export const SESSION_UPDATE_AGE_S = DAY_S;

/** Préfixe des cookies de connexion (`rendo.session_token`, ou `__Secure-rendo.session_token` en HTTPS). */
export const AUTH_COOKIE_PREFIX = "rendo";

export interface AuthSettings {
  db: DbClient;
  /** Adresse publique du site (`https://…` en recette et en production). */
  baseURL: string;
  secret: string | undefined;
  /** Envoi du code quand Better Auth le demande lui-même (voir `sendVerificationOTP` ci-dessous). */
  sendLoginCode: (email: string, code: string) => Promise<void>;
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

/** Les données d'un compte, avec l'adresse remise en forme (`normalizeEmailAddress`) si elle est donnée. */
export function withNormalizedEmail<T extends object>(user: T): T {
  const email = (user as { email?: unknown }).email;
  return typeof email === "string" ? { ...user, email: normalizeEmailAddress(email) } : user;
}

export function createAuth(settings: AuthSettings) {
  return betterAuth({
    appName: "Rendo",
    baseURL: settings.baseURL,
    secret: settings.secret,
    database: prismaAdapter(settings.db, { provider: "postgresql" }),
    emailAndPassword: { enabled: false },
    session: { expiresIn: SESSION_EXPIRES_IN_S, updateAge: SESSION_UPDATE_AGE_S },
    // Limitation de débit de Better Auth coupée : la nôtre (base de données, par adresse e-mail et par adresse
    // IP) est appliquée par les actions de P1 (ticket 008, CA6).
    rateLimit: { enabled: false },
    telemetry: { enabled: false },
    // Adresse toujours en minuscules sans espaces autour, quel que soit le chemin (code e-mail, Google, changement
    // d'adresse) : une adresse = un compte (ADR 005, complément 2, point 3 ; contrainte `CHECK` de la base).
    databaseHooks: {
      user: {
        create: { before: async (user) => ({ data: withNormalizedEmail(user) }) },
        update: { before: async (user) => ({ data: withNormalizedEmail(user) }) },
      },
    },
    advanced: {
      // Identifiants UUID créés par la base (`@default(uuid())`, schéma du ticket 002).
      database: { generateId: false },
      cookiePrefix: AUTH_COOKIE_PREFIX,
      useSecureCookies: shouldUseSecureCookies(settings.baseURL),
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax" },
    },
    plugins: [
      emailOTP({
        otpLength: LOGIN_CODE_LENGTH,
        expiresIn: LOGIN_CODE_VALIDITY_MIN * 60,
        allowedAttempts: LOGIN_CODE_MAX_ATTEMPTS,
        // Seule une empreinte du code est gardée en base.
        storeOTP: "hashed",
        // Appelé seulement si Better Auth envoie lui-même un code ; P1 crée le code puis l'envoie elle-même.
        sendVerificationOTP: async ({ email, otp }) => settings.sendLoginCode(email, otp),
      }),
      // Pose les cookies de session depuis les actions serveur de Next.js ; doit rester le dernier.
      nextCookies(),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

/** Adresse publique du site : `BETTER_AUTH_URL`, sinon celle donnée par Render, sinon le poste local. */
export function resolveBaseURL(env: Record<string, string | undefined>): string {
  return env.BETTER_AUTH_URL || env.RENDER_EXTERNAL_URL || "http://localhost:3000";
}
