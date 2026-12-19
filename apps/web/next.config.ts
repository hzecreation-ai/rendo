import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { loadRootEnv } from "./src/load-root-env";
import { buildSecurityHeaders } from "./src/security-headers";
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
};

// Traductions (next-intl, ticket 007) : langue de chaque requête et messages dans `src/i18n/request.ts`.
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
