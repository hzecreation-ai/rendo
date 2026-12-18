# Ticket 052 — Règle de lint : les liens de l'espace du professionnel passent par ProgressLink

- **Statut** : en revue
- **Taille** : XS
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 046 (fusionné)
- **Besoins** : ENF (simplicité, réseau mobile faible)
- **Recette PO** : non requise
- **Branche** : `fix/052-lint-progress-link`

## Besoin
Suggestion de la revue + QA du ticket 046, retenue par le PO le 2026-12-18 : un lien Next.js ajouté plus tard dans l'espace du professionnel sans `ProgressLink` n'aurait pas de barre de chargement, et le problème « j'appuie et rien ne bouge » reviendrait en silence. À faire avant le pilote.

## Objectif
Une règle de lint refuse l'import de `next/link` dans `apps/web/src/app/(app)/pro/(espace)/` et renvoie vers `ProgressLink`.

## Critères d'acceptation
- CA1 : `pnpm lint` échoue sur un import de `next/link` dans l'espace du professionnel, avec un message qui cite `ProgressLink`.
- CA2 : `progress-link.tsx` lui-même et les autres parties du site ne sont pas concernés.
- CA3 : contre-épreuve écrite dans la fiche (import ajouté puis retiré).

## Réalisation
Fait le 2026-12-18.

- **Règle** (`eslint.config.mjs`) : nouveau bloc `no-restricted-imports` sur `apps/web/src/app/(app)/pro/(espace)/**/*.{ts,tsx}`, qui refuse `next/link` avec le message « Dans l'espace du professionnel, utilisez `ProgressLink` (`apps/web/src/navigation/progress-link.tsx`) à la place de `next/link` : il affiche la barre de chargement (tickets 046 et 052) ». Aucune nouvelle dépendance.
- **Point d'attention pour la revue** : dans la configuration ESLint « à plat », les options d'une même règle ne se cumulent pas entre blocs ; le dernier bloc l'emporte. Les interdictions générales (`livekit-server-sdk`, `web-push`) sont donc sorties dans une constante `externalServicePaths`, reprise par les deux blocs, pour ne pas les perdre dans l'espace du professionnel.
- **CA2** : `progress-link.tsx` est dans `apps/web/src/navigation/`, hors du dossier visé ; les autres pages (dont `(produit)/pro/connexion`) ne sont pas concernées.

**Contre-épreuve (CA1, CA2, CA3)** : ajout temporaire de `import Link from "next/link"` et `import "livekit-server-sdk"` dans `(espace)/lien/page.tsx`, et de `import Link2 from "next/link"` dans `(produit)/pro/connexion/page.tsx`, puis `pnpm exec eslint` sur ces deux fichiers et sur `progress-link.tsx` :

- `(espace)/lien/page.tsx` : 2 erreurs, `next/link` (message citant `ProgressLink`) et `livekit-server-sdk` (interdiction générale toujours active) ; sortie en échec ;
- `connexion/page.tsx` et `progress-link.tsx` : aucune erreur.

Imports retirés ensuite (fichiers restaurés, rien d'autre de modifié).

**Comment tester** : refaire la contre-épreuve ci-dessus, ou `pnpm lint`.

**Suite** : `pnpm check` vert (format, lint, types, build ; 1 915 tests unitaires et d'intégration : domain 529, web 711, db 269, i18n 165, integrations 130, racine 71, jobs 40). Pas d'e2e : rien de visible.

## Revue + QA

## PR
