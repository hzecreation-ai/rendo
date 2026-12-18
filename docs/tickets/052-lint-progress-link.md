# Ticket 052 — Règle de lint : les liens de l'espace du professionnel passent par ProgressLink

- **Statut** : terminé — fusionné dans develop (18/12/2026, PR #84)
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

## Revue + QA (18/12/2026)

**Verdict : vert**. La règle refuse bien `next/link` dans tout l'espace du professionnel, sans perdre aucune interdiction existante.

### Suite complète
- Commande : `pnpm check` (worktree QA, après `pnpm install --frozen-lockfile`). Pas d'e2e : rien de visible.
- Résultat : vert, 1 915 tests, 0 échec (domain 529, web 711, db 269, i18n 165, integrations 130, racine 71, jobs 40) ; lint, types, format et build verts.

### Critères d'acceptation
- CA1 : ✅ contre-épreuve QA ci-dessous (message citant `ProgressLink`, sortie en échec).
- CA2 : ✅ configuration effective de `progress-link.tsx` et des pages hors espace inchangée (pas de `next/link` interdit).
- CA3 : ✅ contre-épreuve du développeur écrite dans la fiche, rejouée par la QA.

### Conditions de vérification
- Sans objet (aucun changement visible).

### Revue de code
Bloquant :
- (aucun)
Important :
- (aucun)
Mineur :
- Un `import("next/link")` dynamique ou `next/link.js` échapperaient à la règle ; aucun usage plausible, pas de correction demandée.

**Aucune interdiction perdue** : la configuration effective de `no-restricted-imports` (`eslint --print-config`) a été comparée entre `develop` et la branche sur 10 fichiers : trois de l'espace (`lien/page.tsx`, `actions.ts`, `(menu)/layout.tsx`), `progress-link.tsx`, `global-not-found.tsx`, `apps/jobs`, `packages/db`, `packages/i18n`, `packages/domain`, `packages/integrations`. Sept sont strictement identiques ; les trois de l'espace gardent `livekit-server-sdk` et `web-push` et gagnent seulement `next/link`. Le bloc de `packages/domain` (liste `impureLibraries`) ne recoupe pas le nouveau bloc. Les parenthèses de `(app)`, `(espace)` et `(menu)` sont bien prises par le motif (vérifié sur `(espace)/(menu)/layout.tsx`).

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA
- Cas T052-01 dans `docs/tests.md` (partie 7.39).

### Contre-épreuves
- Ajout temporaire de `export { default as QaLink } from "next/link"` dans `(espace)/(menu)/layout.tsx` (dossier à parenthèses imbriquées, réexport) et de `import "web-push"` dans `(espace)/actions.ts`, puis `pnpm exec eslint` sur ces deux fichiers et `progress-link.tsx` : 2 erreurs (`next/link` avec le message `ProgressLink`, `web-push` avec le message d'architecture), sortie 1 ; `progress-link.tsx` sans erreur. Ajouts annulés, `git diff` vide.

### Non vérifié
- Rien d'utile : changement de configuration de lint seulement, sans effet à l'exécution.

## PR
