import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { loadRootEnv } from "./src/load-root-env";
import { buildSecurityHeaders } from "./src/security-headers";

const repositoryRoot = path.resolve(import.meta.dirname, "../..");

// Les réglages locaux (`.env.local`) sont à la racine du dépôt, partagés avec `@rdv/db`.
loadRootEnv(repositoryRoot);

const isDev = process.env.NODE_ENV === "development";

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
    return [{ source: "/:path*", headers: buildSecurityHeaders({ isDev }) }];
  },
};

// Traductions (next-intl, ticket 007) : langue de chaque requête et messages dans `src/i18n/request.ts`.
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
