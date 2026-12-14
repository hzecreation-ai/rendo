import path from "node:path";
import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";
import { buildSecurityHeaders } from "./src/security-headers";

const repositoryRoot = path.resolve(import.meta.dirname, "../..");

// Les réglages locaux (`.env.local`) sont à la racine du dépôt, partagés avec `@rdv/db`.
loadEnvConfig(repositoryRoot);

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  // Les paquets du dépôt sont publiés en TypeScript source : Next.js les compile avec l'application.
  transpilePackages: ["@rdv/db", "@rdv/domain", "@rdv/i18n", "@rdv/integrations"],
  poweredByHeader: false,
  turbopack: {
    root: repositoryRoot,
  },
  async headers() {
    return [{ source: "/:path*", headers: buildSecurityHeaders({ isDev }) }];
  },
};

export default nextConfig;
