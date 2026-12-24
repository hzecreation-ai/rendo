# BUG-037 — En arabe, le titre d'onglet de P1 à P6 finit par « Rendo » au lieu de « روندو »

- **Statut** : corrigé, PR #145
- **Gravité** : cosmétique
- **Trouvé le** : 24/12/2026, pendant le ticket 029-b
- **Tickets liés** : 029-b, 008, 009, 010, 011, 016, 018, 020
- **Branche** : `fix/BUG-036-contrastes-et-titres-arabes` (avec le BUG-036, un commit par sujet)

## Étapes pour reproduire
1. Passer le site en arabe.
2. Ouvrir la connexion du professionnel (P1), puis son profil, ses créneaux (mise en route et Réglages), son lien, son agenda et un rendez-vous.
3. Lire le titre de l'onglet.

## Attendu
« … · روندو », comme sur les autres pages en arabe (Réglages, Vos clients, Thème, Mes rendez-vous…).

**Choix du PO (2026-12-24)** : « روندو » dans tous les titres d'onglet arabes, français inchangé (décision 29).

## Obtenu
« … · Rendo ». Reproduit par les tests, Chromium et WebKit.

## Piste
« Rendo » est écrit en dur dans six `generateMetadata` (P1 à P5 et P3 depuis les Réglages), et dans deux textes arabes : `proAppointment.pageTitle` (P6) et `sampleElements.metaTitle` (page d'exemple interne).

## Correction
- Les six pages prennent le nom dans la clé existante `product.name`. Français identique.
- `proAppointment.pageTitle` → « موعد · {client} · روندو » ; `sampleElements.metaTitle` → « العناصر الأساسية · روندو ».

**Inchangé, exprès** : titres bilingues (`notFound.metaTitleBilingual`, `offline.pageTitle`), `manifest.*`, `preview.generic.*`, titres sans nom de produit, corps des pages.

## Tests
Plan : `docs/tests.md`, partie 7.83. Vus échouer avant la correction : 28 tests e2e (sept titres, 4 projets) et le test unitaire sur les titres arabes.

- Mise en forme, lint, types : verts. `@rdv/i18n` 240, `@rdv/web` 1541 : tous réussis.
- e2e des neuf specs modifiées, Chromium et WebKit : tous réussis.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/i18n test messages.test.ts` ; `pnpm --filter @rdv/web build:e2e`, puis, depuis `e2e/`, `pnpm exec playwright test votre-profil vos-creneaux votre-lien rendez-vous-pro`.
- Sur l'appareil de test : non vérifié sur appareil. En arabe sur ordinateur, ouvrir l'agenda et lire l'onglet.

## Fichiers modifiés
- `apps/web/src/app/(app)/` : `page.tsx` de `(produit)/pro/connexion`, `pro/(espace)/profil`, `creneaux`, `reglages/creneaux`, `lien`, `(menu)`
- `packages/i18n/src/messages/ar/proAppointment.json`, `sampleElements.json` ; `messages.test.ts`
- e2e : `votre-profil`, `vos-creneaux`, `votre-lien`, `rendez-vous-pro`, `reglages`, `axe-tous-les-ecrans` (attentes alignées) ; `pro-connexion`, `agenda-jour`, `elements-de-base` (titre arabe ajouté)
- `docs/tests.md`

## Revue + QA (24/12/2026)

**Verdict : vert.** Aucun bloquant, aucun important. CI de la PR #145 et essais locaux : voir la fiche BUG-036.

### Vérifié
- **Tous les titres d'onglet arabes**, relevés dans chaque page de `apps/web/src/app` et chaque fichier de textes : aucun « Rendo » en lettres latines, sauf les deux titres bilingues. Rien d'oublié par la liste du PO.
- **Français identique** : aucun fichier français modifié ; `product.name` vaut « Rendo ».
- **Inchangés** : titres bilingues, manifeste, aperçus de lien.
- `@rdv/i18n` 240 et `@rdv/web` 1562 tests réussis.

### Correction faite par la QA (commit séparé)
- Le test unitaire ne lisait pas le titre de la page de présentation (`landing.meta.title`), déjà juste. Il le lit maintenant.

### Contre-épreuve (annulée)
- « Rendo » remis dans ce titre : le test échoue et nomme la clé. Avant ma correction, elle n'était pas dans la liste contrôlée.

### Non vérifié
- Sur appareil. Relecture par un locuteur natif.
