import path from "node:path";
import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import createNextIntlPlugin from "next-intl/plugin";
import { HIDDEN_ADMIN_REWRITES } from "./src/admin/admin-address";
import { loadRootEnv } from "./src/load-root-env";
import { buildSecurityHeaders } from "./src/security-headers";
import { assertProductionConfig } from "./src/server/production-config";
import { assertProductionPrivacySettings } from "./src/server/privacy-settings";

const repositoryRoot = path.resolve(import.meta.dirname, "../..");

// Les réglages locaux (`.env.local`) sont à la racine du dépôt, partagés avec `@rdv/db`.
loadRootEnv(repositoryRoot);

// Garde de production (ticket 037 ; avis de l'architecte du 2026-12-19, partie 1.1) : avec `SEARCH_INDEXING=1`,
// pas de fabrication ni de démarrage sans nom du responsable ni adresse de contact valides (les pages
// « Confidentialité » et « Supprimer votre compte » seraient fausses). Chez Render, l'ancienne version reste en ligne.
assertProductionPrivacySettings(process.env);

const isDev = process.env.NODE_ENV === "development";

// CSP de la visio (ticket 022-c) : l'hôte de `LIVEKIT_URL` lu au build ; les adresses du serveur LiveKit local
// seulement en développement et dans le build des tests de bout en bout (`build:e2e`, `scripts/build-for-e2e.mjs`).
const securityHeaders = buildSecurityHeaders({
  isDev,
  videoServerUrl: process.env.LIVEKIT_URL,
  allowsLocalVideoServer: process.env.CSP_ALLOWS_LOCAL_VIDEO_SERVER === "1",
});

const nextConfig: NextConfig = {
  // Les paquets du dépôt sont publiés en TypeScript source : Next.js les compile avec l'application.
  transpilePackages: ["@rdv/db", "@rdv/domain", "@rdv/i18n", "@rdv/integrations"],
  poweredByHeader: false,
  experimental: {
    // Page « introuvable » commune à plusieurs mises en page racines (`app/global-not-found.tsx`, ticket 039).
    globalNotFound: true,
  },
  turbopack: {
    root: repositoryRoot,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Administration cachée (ticket 059-k, CA6) : voir `src/admin/admin-address.ts`.
  async rewrites() {
    return { beforeFiles: HIDDEN_ADMIN_REWRITES, afterFiles: [], fallback: [] };
  },
};

// Traductions (next-intl, ticket 007) : langue de chaque requête et messages dans `src/i18n/request.ts`.
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/**
 * Garde de configuration de production (ticket 028-a), à côté de celle du ticket 037. Next.js donne la phase :
 * à la construction, les réglages dont seul le serveur a besoin ne sont pas exigés ; ils le sont au démarrage.
 */
export default function config(phase: string): NextConfig {
  assertProductionConfig(process.env, phase === PHASE_PRODUCTION_BUILD ? "build" : "start");
  return withNextIntl(nextConfig);
}
