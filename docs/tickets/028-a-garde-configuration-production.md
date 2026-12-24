# Ticket 028-a — Garde de configuration de production et garde du jeu de démonstration

- **Statut** : à faire
- **Taille** : M
- **Étape** : 10 — Prêt pour le pilote
- **Ticket parent** : 028
- **Dépendances** : aucune
- **Besoins** : périmètre points 1 à 7 ; architecture parties 5.4, 9, 12.2 ; ADR 002
- **Recette PO** : sans objet
- **Branche** : `feature/028-a-garde-configuration-production` (deux PR, voir « Effet de la fusion sur la recette »)

## Besoin (porteur)
« Livraison : version taguée, build signé, publication par le porteur » (processus, `CLAUDE.md`). Une production mal réglée doit refuser de démarrer, pas envoyer de faux messages en silence.

## Objectif
En production, le site et la tâche planifiée refusent de démarrer tant qu'un réglage obligatoire manque ou reste en mode faux, en nommant le réglage. Le jeu de démonstration ne peut plus se charger en production.

## Périmètre
Marqueur de production : `SEARCH_INDEXING=1`, le seul du projet (ticket 037). Deux gardes, parce que `apps/web` et `apps/jobs` ne peuvent pas s'importer :

**1. Site** — fonction pure `findProductionConfigProblems(env)`, qui rend des **noms** de réglages, appelée par `next.config.ts` (construction et démarrage) à côté de `assertProductionPrivacySettings`. Refus si :

| Réglage | Refus en production |
|---|---|
| `SITE_URL` | absent, pas en HTTPS, ou hors du domaine du produit |
| `BETTER_AUTH_URL` | différent de `SITE_URL` |
| `BETTER_AUTH_SECRET`, `DATABASE_URL` | absent au **démarrage** (voir CA3) |
| `EMAIL_MODE`, `WHATSAPP_MODE`, `LIVEKIT_MODE` | différent de `real` |
| `RESEND_API_KEY`, `EMAIL_FROM` | absent ; expéditeur hors du domaine du produit |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` | absent |
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | absent |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | un seul des deux |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | une seule des deux (les deux absentes : avertissement) |
| `REMINDERS_VISIBLE`, `VIDEO_VISIBLE`, `CLIENT_ACCOUNT_VISIBLE`, `PRO_WHATSAPP_LOGIN_VISIBLE` | différent de `true` |
| `STAGING_MANAGE_LINK_VISIBLE`, `FAKE_EMAIL_OUTBOX_DIR`, `FAKE_WHATSAPP_OUTBOX_DIR`, `DEMO_DATA`, `PUSH_MODE=fake` | présent |

`ANDROID_CERT_SHA256` absent : avertissement seulement.

**2. Tâche planifiée** — dans `apps/jobs/src/job-environment.ts`, avec le même marqueur : `WHATSAPP_MODE=real`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `VIDEO_VISIBLE=true`, en plus de `BETTER_AUTH_SECRET`, déjà exigé (BUG-022).

**3. Hors production** : avertissements au journal, jamais de refus (exemple : `REMINDERS_VISIBLE=true` avec WhatsApp en faux).

**4. Jeu de démonstration** : `db:seed` refuse quand `RENDER=true` sans `DEMO_DATA=allowed`. Aujourd'hui il ne refuse que `NODE_ENV=production`, absent pendant la construction chez Render.

## Fichiers concernés
- `apps/web/src/server/production-config.ts` et son `.test.ts` (nouveaux) ; `apps/web/next.config.ts`. Imports relatifs seulement : `next.config.ts` ne charge pas les paquets `@rdv/*`, donc **ne pas** importer `feature-flags.ts`. `PRODUCT_DOMAIN` vient de `apps/web/src/seo/site.ts`. Modèle : `apps/web/src/server/privacy-settings.ts`
- `apps/jobs/src/job-environment.ts` et son test
- `packages/db/src/seed.ts` (`runSeed`) et son test
- `render.yaml` ; `tests/render-blueprint.test.ts` (`PUBLIC_VALUES`, qui fixe aussi le nombre de valeurs en clair)
- `.env.example` ; `docs/deploiement.md` (tableau des variables)

## Critères d'acceptation
- [ ] CA1 : avec le marqueur, chaque ligne du tableau provoque un refus ; tous les problèmes sont listés d'un coup.
- [ ] CA2 : les messages ne contiennent que des noms de réglages et une raison courte ; **jamais une valeur** (test avec des valeurs repérables).
- [ ] CA3 : la garde du site s'applique à la construction et au démarrage. Un réglage que Render ne fournirait qu'au démarrage n'est contrôlé qu'à ce moment ; vérifier dans la documentation Render lesquels, date notée.
- [ ] CA4 : la tâche planifiée refuse de démarrer (journal et code de sortie 1), comme au BUG-022.
- [ ] CA5 : sans le marqueur, aucun refus : poste, tests, CI et **réglages actuels de la recette** (`VIDEO_VISIBLE=true`, `LIVEKIT_MODE=real`, lien d'essai du 044, WhatsApp et e-mail en faux) ; un test porte ce cas.
- [ ] CA6 : `db:seed` : refus avec `RENDER=true` sans `DEMO_DATA=allowed`, avant toute écriture ; accepté avec ; inchangé hors de Render ; `NODE_ENV=production` toujours refusé.
- [ ] CA7 : `render.yaml` : seul ajout `DEMO_DATA=allowed`. Les deux `plan: free`, la région, `buildCommand` et le bloc `cron` en commentaire ne changent pas ; les tests qui le garantissent restent tels quels.
- [ ] CA8 : `pnpm check` et `pnpm test:e2e` verts.

## Effet de la fusion sur la recette
D'après la documentation Render lue le 2026-12-24 (https://render.com/docs/infrastructure-as-code et https://render.com/docs/blueprint-spec) :
- **Ce qui se passe** : si la synchronisation automatique du Blueprint est active (réglage par défaut), une fusion dans `develop` qui modifie `render.yaml` ajoute `DEMO_DATA` au site de recette et le redéploie. Les réglages saisis à la main et absents du fichier sont conservés. Ceux qui sont dans le fichier avec une valeur reprennent celle du fichier.
- **Aucune dépense, aucun changement d'offre** : site et base restent en `free`, aucun service n'est créé, la tâche planifiée reste en commentaire.
- **Risque** : Render ne documente pas l'ordre entre le déploiement du commit et la synchronisation. Si le déploiement part avant que `DEMO_DATA` existe, `db:seed` refuse et la construction échoue. La version précédente reste en ligne, aucune donnée n'est perdue ; un nouveau déploiement suffit à corriger.
- **Parade : deux PR, dans cet ordre** (remplace la consigne « même PR » du tri) :
  1. `DEMO_DATA=allowed` dans `render.yaml`, et le test du Blueprint. Sans effet sur le comportement.
  2. Après avoir vérifié dans Render que la variable est présente et la recette en ligne : les gardes (site, tâche planifiée, `seed.ts`).
- Si la synchronisation automatique est coupée : lancer la synchronisation à la main, ou saisir `DEMO_DATA=allowed` dans Render, entre les deux PR. L'accès à Render est celui du porteur : le chef de projet lui demande cette vérification.

## Tests attendus
Unitaires, un cas par règle ; cas « recette actuelle » ; cas « production complète » (valeurs factices) → aucun problème ; refus du jeu de démonstration sans connexion à la base. Contre-épreuve : retirer une règle fait échouer son test.

## Sécurité
Aucune valeur dans les journaux de construction, visibles dans Render. La garde ne remplace pas le contrôle à la main du 028 (droits des clés, domaines).

## Changement visible
Non. Aucune capture.

## Travail en parallèle
- `tests/render-blueprint.test.ts` : aussi 028-b, qui attend ce ticket.
- `.env.example` et le tableau de `docs/deploiement.md` : aussi 012-a (lignes différentes).
- `apps/jobs` : 021-y touche d'autres fichiers.
- Les noms `EMAIL_MODE` et `EMAIL_FROM` sont fixés : pas besoin d'attendre 012-a.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : réglage absent, vide, mal écrit
- [x] Valeurs extrêmes : espaces autour d'une valeur, adresse finissant par « / »
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun texte visible dans le produit.

## Hors périmètre
- Créer la production (028), son plan Render (028-b), passer la recette en payant (choix du porteur).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-24, architecte : deux gardes et deux PR, pour les raisons ci-dessus. Reprend le garde-fou du CA7 et la décision du 2026-12-15 (`SITE_URL`) du 028.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
