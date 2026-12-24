# BUG-044 — Heures décalées quand la base PostgreSQL n'est pas réglée sur UTC

- **Statut** : revue + QA verte, à fusionner
- **Gravité** : majeure (heures fausses), mais seulement avec une base réglée sur un autre fuseau ; la recette n'a pas été contrôlée ici
- **Trouvé le** : 24/12/2026, pendant les essais du ticket 029-d
- **Tickets liés** : 029-d, 003 (heures calculées par le serveur, ADR 006)
- **Branche** : `fix/BUG-043-journal-connexion-et-fuseau-base` (partagée avec BUG-043)

## Étapes pour reproduire
1. Régler une base de test à soi sur un fuseau en avance sur UTC (`ALTER DATABASE … SET TimeZone`).
2. Y enregistrer un rendez-vous par un autre programme que le site, avec une heure UTC explicite.
3. Ouvrir la page du rendez-vous (C4).

## Attendu
La même heure, quel que soit le réglage de la base.

## Obtenu
Une heure de trop avec `Africa/Casablanca` à UTC+1 ; neuf heures avec `Asia/Tokyo` (reproduit par le test d'intégration).

## Cause
Aucune requête du projet : c'est le pilote `@prisma/adapter-pg` 7.10.1, qui suppose une connexion en UTC.
- **Lecture** : il remplace le décalage de la date reçue par `+00:00` au lieu de convertir (`normalize_timestamptz`).
- **Écriture** : il envoie la date en UTC, sans décalage (`formatDateTime`) ; PostgreSQL la lit dans le fuseau de la connexion.

Les deux erreurs se compensent quand le site relit ce qu'il a écrit. Le décalage apparaît avec une heure écrite par un autre programme (les tests de bout en bout), avec `now()`, ou si le réglage change. Les requêtes SQL brutes du projet passent par le même pilote : même cause, rien à y corriger.

## Correction
`packages/db/src/client.ts` : chaque connexion s'ouvre avec `-c TimeZone=UTC`, dans l'`options` de PostgreSQL. Le site, la tâche planifiée, le jeu de démonstration et les tests passent tous par `createDbClient`.
- Le pilote `pg` ne garde qu'une valeur d'`options`, et celle de l'adresse remplacerait la nôtre : elle est lue, puis complétée. `PGOPTIONS` reste lue si l'adresse n'a pas d'`options`. Les autres réglages de l'adresse sont gardés.
- Une adresse sans `options` est transmise telle quelle.

Ne change pas : le schéma, les migrations, les heures affichées avec une base en UTC.

## Tests
`docs/tests.md`, partie 7.79, B044-01 à 03 : rouges avant la correction, verts après.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/db test client.int`
- Sur l'appareil de test : sans objet avec une base en UTC.

## Fichiers modifiés
- `packages/db/src/client.ts`, `packages/db/src/client.int.test.ts` (nouveau)
- `docs/tests.md` : partie 7.79

## Points d'attention pour la revue
- **Données existantes** : une base restée sur un autre fuseau a des heures rangées avec un décalage, qui se verrait après cette correction. Avant la mise en ligne, vérifier `SHOW TimeZone` sur la recette et la production : si la réponse est UTC, rien à faire.
- Un relais de connexions comme PgBouncer refuse `options` par défaut (`ignore_startup_parameters`). Le projet n'en utilise pas ; à revoir s'il en arrive un.

## Résultats sur le poste (24/12/2026, `develop` fusionné)
Format, lint, types : verts. Tests : db 357 (dont les 6 de cette fiche), jobs 102, web 1480, tous verts. Suite complète : laissée à la CI.

## Revue + QA (24/12/2026)

**Verdict : vert.** Toutes les connexions du produit sont en UTC. Résultats des suites : fiche BUG-043.

### Vérifié
- **Tous les accès** : ✅ site, tâche planifiée, jeu de démonstration, mesure de performance et bases de test passent par `createDbClient`, seul endroit qui crée un client Prisma. Deux exceptions sans effet : les migrations (aucune heure écrite) et l'exécuteur SQL des tests de bout en bout.
- **Formes d'adresse** : ✅ huit adresses comparées à ce que le pilote seul en lit (essai non gardé) : avec et sans `options`, `options` vide, `sslmode`, `uselibpqcompat`, nom d'application, adresse par socket, mot de passe avec `@ / ? # % + & = :`, espace et accent. Compte, mot de passe, serveur, base et SSL identiques ; UTC toujours en dernier.
- **Base locale** : ✅ réglée sur `Etc/UTC`.

### Données écrites avant la correction
Rien à faire si la base était en UTC. Sinon :
- les heures écrites **par le site** sont rangées décalées de l'écart du fuseau : avec une base à UTC+1, un rendez-vous s'afficherait une heure trop tôt, et son rappel partirait une heure trop tôt ;
- les heures posées par la base elle-même (`now()`) ou par un autre programme sont justes : un décalage général de toutes les colonnes serait donc faux.

### Revue de code
Bloquant, important : (aucun).
Mineur (non corrigé) : le contrôle `SHOW TimeZone` avant la mise en ligne n'est écrit que dans cette fiche ; à reporter dans `docs/deploiement.md`.

### Contre-épreuves
UTC retiré → 6 rouges ; `options` laissées dans l'adresse → 2 rouges ; `PGOPTIONS` ignorée → 1 rouge. Annulées, `git diff` vide.

### Non vérifié
- Fuseau réel de la base de recette et de production.
