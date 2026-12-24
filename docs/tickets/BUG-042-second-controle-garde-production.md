# BUG-042 — Second contrôle de la garde de production

- **Statut** : corrigé, PR #136
- **Gravité** : mineure (sécurité ; à fusionner avant le 028)
- **Trouvé le** : 24/12/2026, par la relecture de sécurité (029-d)
- **Tickets liés** : 028-a, 028-b, 028-c, 028, BUG-041
- **Branche** : `fix/BUG-040-durcissement-entrees-serveur` (commune avec BUG-040 et BUG-041)

## Étapes pour reproduire
Tests marqués « BUG-042 » (partie « Tests »).

## Attendu
Décision de l'architecte du 2026-12-24 (fiche 028-c, « Décisions », point 6). Sans `SEARCH_INDEXING=1` :
- le **site** refuse de se construire et de démarrer si `SITE_URL` ou `BETTER_AUTH_URL` désigne le domaine du produit (avec ou sans `www`), ou si Render sert la branche `main` (`RENDER=true` et `RENDER_GIT_BRANCH=main`) ;
- la **tâche planifiée** applique la règle de la branche `main` ;
- l'erreur nomme seulement le réglage manquant.

La recette (branche `develop`, aucune des deux adresses), un poste local et la CI, même lancée sur `main`, continuent à démarrer.

## Obtenu
La garde du 028-a dépendait du seul marqueur.

## Piste
Compléter les deux gardes existantes (`production-config.ts`, `job-environment.ts`).

## Correction
- **Site** : `findProductionConfigProblems` rend un seul problème, `SEARCH_INDEXING`, quand la configuration est celle de la production sans son marqueur. L'hôte est lu largement : majuscules, port, chemin, protocole absent, espaces.
- **Tâche** : `MissingProductionMarkerError`, levée avant tout travail. Même portée que la garde du 028-a : `scheduled` et `send-reminders` ; `daily-purge` lancée seule n'est pas concernée.
- **Ne change pas** : les contrôles faits quand le marqueur est posé, ni les avertissements.
- `docs/deploiement.md` : règle ajoutée, avec la consigne de ne jamais poser ces deux adresses sur la recette.

## Tests
- Écrits d'abord : 11 rouges pour le site, 1 pour la tâche ; verts après.
- Recette, poste local et CI sur `main` : cas acceptés dans les deux gardes ; `tests/render-blueprint.test.ts` vérifie que `render.yaml` reste sur `develop` sans ces réglages.
- Essais réels : `next build` refusé avec `RENDER=true` et `RENDER_GIT_BRANCH=main`, ou `SITE_URL` sur le domaine du produit ; accepté avec la branche `develop`. Même résultat pour `next start` (essayé avec `main`, `develop` et sans variable) et pour la tâche (`run-job.mjs scheduled`, `main` : code 1).

**Résultats de la branche (BUG-040, 041 et 042), le 24/12/2026** :
- Mise en forme, lint et types verts ; construction verte.
- Tests unitaires et d'intégration, **3 125, 0 échec** : racine 115, i18n 237, domain 581, integrations 244, db 351, web 1 493, jobs 104. Les paquets avec base ont été rejoués : coupures du port 5433 sur le poste pendant les premiers passages.
- Bout en bout liés (`visio`, `lien-de-langue`, `pro-connexion`, `compte-client-email`, `reglages`), quatre navigateurs : 416 tests, 39 sautés par construction, 298 verts au premier passage ; les 79 autres, tombés pendant des coupures du port de la base ou de LiveKit sur le poste, sont verts une fois rejoués.
- Site construit et démarré : 5 Mo envoyés à l'entrée en visio, avec ou sans longueur annoncée, donnent 413.
- Suite complète : à la CI.

## Comment tester
- Test ciblé : commandes de la partie 7.78 de `docs/tests.md`.
- Sur l'appareil de test : sans objet (rien de visible).

## Fichiers modifiés
- `apps/web/src/server/production-config.ts` et son test
- `apps/jobs/src/job-environment.ts` et son test
- `tests/render-blueprint.test.ts`
- `docs/deploiement.md`, `docs/tests.md`

## Points d'attention pour la revue
- `render.production.yaml` (028-b, lu seulement) pose le marqueur sur le site et sur la tâche : accepté.
- Non vérifié : valeurs réelles de `RENDER` et `RENDER_GIT_BRANCH` pendant une construction chez Render (documentées, déjà utilisées par le 044).

## Revue + QA (24/12/2026)

**Verdict : vert**, sous réserve de la suite complète en CI.

### Suites (en local)
- Mise en forme, lint, types : verts ; construction du site de test : verte.
- Tests unitaires et d'intégration, 0 échec : racine 155, domain 581, jobs 104, i18n 237, web 1 495. `db` et `integrations` : non touchés, laissés à la CI.
- Bout en bout liés (`lien-de-langue`, `pro-connexion`, `compte-client-email`, `ajouter-adresse`, `reglages`, `visio`, `visio-erreurs`), quatre navigateurs : 459 verts, 0 échec, 81 sautés par construction (surtout la visio hors Chromium).

### Critères
- Règle du 028-c, point 6 : ✅ site et tâche.
- `next start` réel : ✅ démarrent : poste local, recette (Render, `develop`, sans adresse ni marqueur, même avec un secret court), CI sur `main`, production correcte. ✅ Refusent (code 1) en ne nommant que `SEARCH_INDEXING` : Render sur `main` et adresse du produit, sans marqueur. Aucune valeur au journal.
- `render.yaml` : ✅ reste sur `develop`, sans ces réglages (test).

### Revue de code
Bloquant, important : (aucun).
Mineur :
- `daily-purge` lancée seule n'a pas ce contrôle : même portée que le 028-a, la production ne lance que `scheduled`.

### Contre-épreuves
- Branche `main` ignorée → 1 rouge (site), 1 rouge (tâche) ; contrôle étendu à la CI sur `main` → 2 rouges. Annulées, `git diff` vide.

### Non vérifié
- Valeurs réelles de `RENDER` et `RENDER_GIT_BRANCH` chez l'hébergeur ; `next build` avec ces variables (essai du développeur, non refait).
