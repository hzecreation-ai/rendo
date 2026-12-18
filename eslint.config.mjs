// Configuration ESLint unique pour tout le dépôt (lancée à la racine par `pnpm lint`).
import { builtinModules } from "node:module";
import js from "@eslint/js";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";
import importPlugin from "eslint-plugin-import";
import globals from "globals";
import tseslint from "typescript-eslint";

const webFiles = ["apps/web/**/*.{ts,tsx,js,jsx,mjs}"];

/** Applique une configuration partagée (tableau) aux seuls fichiers donnés. */
function scopeTo(files, configs) {
  return configs.map((config) => ({ ...config, files }));
}

/** Message commun des règles de dépendances (architecture, partie 4). */
const boundaryMessage = (rule) =>
  `Dépendance interdite entre modules (docs/architecture.md, partie 4) : ${rule}`;

/** Bibliothèques qui font des entrées-sorties ou de l'affichage : interdites dans `domain`. */
const impureLibraries = [
  "react",
  "react-dom",
  "next",
  "next/*",
  "@prisma/*",
  "prisma",
  "pg",
  "better-auth",
  "better-auth/*",
  "livekit-client",
  "livekit-server-sdk",
  "web-push",
  // Tous les modules intégrés de Node.js, avec ou sans le préfixe `node:` (`crypto`, `fs/promises`…).
  "node:*",
  ...builtinModules.flatMap((name) => [name, `${name}/*`]),
];

/** Services externes appelés seulement depuis `integrations` (interdits ailleurs). */
const externalServicePaths = [
  {
    name: "livekit-server-sdk",
    message: boundaryMessage("LiveKit (serveur) ne s'appelle que depuis `@rdv/integrations`."),
  },
  {
    name: "web-push",
    message: boundaryMessage("Les notifications ne s'envoient que depuis `@rdv/integrations`."),
  },
];

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/coverage/**",
      "**/generated/**",
      "**/next-env.d.ts",
      "e2e/playwright-report/**",
      "e2e/test-results/**",
      // Outils de pilotage du projet (tableau des tickets), hors du code du produit.
      ".claude/**",
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  // Application Next.js : règles officielles de Next.js (dont accessibilité jsx-a11y et hooks React).
  ...scopeTo(webFiles, nextCoreWebVitals),
  ...scopeTo(webFiles, nextTypeScript),
  {
    files: webFiles,
    settings: { next: { rootDir: "apps/web" } },
  },

  {
    files: ["**/*.{ts,tsx,js,mjs,cjs}"],
    languageOptions: { globals: { ...globals.node } },
  },

  // Dépendances autorisées entre modules (architecture, partie 4). Chaque import est résolu en chemin de
  // fichier : la règle attrape aussi bien `@rdv/db` qu'un chemin relatif `../../db/src`.
  {
    files: ["apps/**/*.{ts,tsx}", "packages/**/*.{ts,tsx}"],
    plugins: { import: importPlugin },
    settings: {
      "import/resolver": {
        typescript: { project: ["apps/*/tsconfig.json", "packages/*/tsconfig.json"] },
        node: true,
      },
    },
    rules: {
      "import/no-restricted-paths": [
        "error",
        {
          zones: [
            {
              target: "./packages/domain",
              from: ["./packages/db", "./packages/integrations", "./packages/i18n", "./apps"],
              message: boundaryMessage("`domain` ne dépend d'aucun autre module."),
            },
            {
              target: "./packages/db",
              from: ["./packages/integrations", "./packages/i18n", "./apps"],
              message: boundaryMessage("`db` dépend de `domain` seulement."),
            },
            {
              target: "./packages/integrations",
              from: ["./packages/db", "./packages/i18n", "./apps"],
              message: boundaryMessage("`integrations` dépend de `domain` seulement, jamais de `db`."),
            },
            {
              target: "./packages/i18n",
              from: ["./packages/domain", "./packages/db", "./packages/integrations", "./apps"],
              message: boundaryMessage("`i18n` ne dépend d'aucun autre module."),
            },
            {
              target: "./apps/web",
              from: ["./apps/jobs"],
              message: boundaryMessage("`web` et `jobs` ne dépendent pas l'un de l'autre."),
            },
            {
              target: "./apps/jobs",
              from: ["./apps/web"],
              message: boundaryMessage("`web` et `jobs` ne dépendent pas l'un de l'autre."),
            },
          ],
        },
      ],
    },
  },

  // `domain` est pur : ni base, ni réseau, ni React (architecture, partie 4).
  {
    files: ["packages/domain/**/*.ts"],
    ignores: ["packages/domain/**/*.test.ts", "packages/domain/*.config.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: impureLibraries,
              message: boundaryMessage("`domain` est une logique pure (aucune entrée-sortie, aucun React)."),
            },
          ],
        },
      ],
    },
  },

  // Les services externes (Meta, LiveKit côté serveur, notifications) ne s'appellent que depuis `integrations`.
  {
    files: ["apps/**/*.{ts,tsx}", "packages/db/**/*.ts", "packages/i18n/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", { paths: externalServicePaths }],
    },
  },

  // Espace du professionnel : chaque lien interne passe par `ProgressLink`, qui allume la barre de chargement
  // (ticket 046). Un `next/link` ajouté ici laisserait l'écran figé pendant le chargement (ticket 052).
  // Les options d'une règle ne se cumulent pas entre blocs : on reprend donc les interdictions générales.
  {
    files: ["apps/web/src/app/(app)/pro/(espace)/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            ...externalServicePaths,
            {
              name: "next/link",
              message:
                "Dans l'espace du professionnel, utilisez `ProgressLink` (`apps/web/src/navigation/progress-link.tsx`) " +
                "à la place de `next/link` : il affiche la barre de chargement (tickets 046 et 052).",
            },
          ],
        },
      ],
    },
  },
);
