# Ticket 028-c — Pas-à-pas des comptes, dans l'ordre

- **Statut** : terminé, PR #134
- **Taille** : S
- **Étape** : 10 — Prêt pour le pilote
- **Ticket parent** : 028
- **Dépendances** : 012-a, 021-y, 028-b
- **Besoins** : architecture parties 8, 12.2 ; ADR 002, 003, 004, 005
- **Recette PO** : sans objet
- **Branche** : `feature/028-c-pas-a-pas-des-comptes`

## Besoin (porteur)
« Le porteur ouvre lui-même les comptes » (décision 17.4). Il doit pouvoir le faire d'une traite, sans attendre l'équipe entre deux étapes.

## Objectif
`docs/deploiement.md` guide le porteur compte par compte, dans l'ordre, jusqu'aux essais réels en recette puis à la production. Réalisé par le `devops`.

## Périmètre
1. **Resend, recette** : compte, clé à droits « envoi seulement », `EMAIL_MODE`, `EMAIL_FROM`, `RESEND_API_KEY` ; limite « seulement votre propre adresse » sans domaine vérifié ; quotas gratuits relevés sur la page des prix.
2. **Meta, recette** : compte développeur, appli, portefeuille, numéro de test, destinataires déclarés, utilisateur système et jeton permanent, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, adresse du webhook et champ `messages` ; commandes du 021-y dans l'ordre (`wa:hello`, `print`, `submit`, `status`).
3. **LiveKit** : adresse du webhook, clé de signature, projet de production en région UE, enregistrement absent.
4. **Passer la recette en payant** : partie existante à compléter (tâche planifiée, coût, retour en arrière).
5. **Production, dans l'ordre** : domaine → DNS → Blueprint `render.production.yaml` → domaine vérifié chez Resend → Meta (vérification de l'entreprise, numéro dédié, nom affiché, modèles redéposés) → LiveKit → Google (client de production, écran d'autorisation publié) → `ANDROID_CERT_SHA256` → alerte de panne.

## Fichiers concernés
`docs/deploiement.md` seulement. Parties existantes à garder : variables de la recette, « Passer la recette en payant », Google, Notifications, Appli Android, Suppression de compte, Confidentialité.

## Critères d'acceptation
- [x] CA1 : un tableau d'entrée donne l'ordre, ce que chaque compte débloque (ticket), le coût et le délai annoncé par le fournisseur, avec sa source.
- [x] CA2 : chaque étape dit où cliquer, quoi copier, dans quel réglage de Render, et comment vérifier que c'est bon.
- [x] CA3 : chaque chapitre est vérifié dans la documentation officielle ; adresse et date notées. Ce qui n'a pas pu être vérifié est marqué comme tel.
- [x] CA4 : points de non-retour signalés : domaine à acheter **avant** le dépôt des modèles (l'adresse y est écrite) ; Blueprint et passage en payant = dépense.
- [x] CA5 : noms de variables, commandes et services identiques au code (012-a, 021-y, 028-a, 028-b).
- [x] CA5 bis : `ANDROID_CERT_SHA256` corrigée partout dans `docs/deploiement.md`, d'abord dans le tableau des variables, qui parle encore de « celle de la clé du Play Store » : c'est l'empreinte de la clé du porteur **plus les trois de Google**, séparées par des virgules, soit quatre dans `assetlinks.json`. Renvoyer à `docs/play-store/pas-a-pas.md`, partie 3, sans recopier.
- [x] CA6 : aucun secret, aucune donnée personnelle, aucune capture d'un compte réel.

## Tests attendus
Pas de test automatique nouveau. La revue vérifie chaque nom de variable et de commande par recherche dans le dépôt (`docs/` n'est pas contrôlé par Prettier).

## Sécurité
Le porteur seul saisit les clés, dans Render ou dans son terminal. Rappeler les droits minimaux de chaque clé et comment la révoquer.

## Changement visible
Non. Aucune capture. Aucun effet sur la recette (documentation ignorée par Render).

## Travail en parallèle
`docs/deploiement.md` est aussi touché par 012-a, 021-y et 028-a (et cité par 026-a, qui écrit ailleurs). Commencer quand on veut ; **fusionner en dernier**.

## Conditions de vérification
Sans objet (documentation).

## Textes exacts
Aucun.

## Hors périmètre
- Ouvrir les comptes ; console Google Play (026-a).

## Questions au porteur
Aucune nouvelle. Déjà posées au tri du 2026-12-24, avec « oui » par défaut : passer la recette en payant quand les comptes Meta sont ouverts ; acheter le domaine en même temps.

## Décisions
- 2026-12-24, architecte, réponses aux points de la réalisation et de la relecture de sécurité (`docs/deploiement.md` corrigé en conséquence) :
  1. **Ordre de production : d'accord.** Domaine, valeurs des quatre comptes, puis Blueprint. La garde du 028-a et la saisie unique des réglages `sync: false` l'imposent. Cet ordre remplace celui du « Périmètre », point 5. Les webhooks et la publication Google restent après, car ils demandent un site en ligne.
  2. **Blueprint de la recette sur `develop` : au 021-z** (CA0), avant le passage en payant, et non au 028. *Auto Sync* coupé d'abord, pour relire avant d'appliquer.
  3. **Conditions d'utilisation : à prévoir pour Meta et Google, pas pour Google Play.** Les documentations se contredisent :
     - Meta, réglages de l'appli : champ « required to switch your app to Live mode » ([page](https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/basic-settings)). Meta, cas d'usage WhatsApp : la liste de ce qu'il faut pour publier cite icône, confidentialité et suppression des données, **pas** les conditions ([page](https://developers.facebook.com/documentation/development/create-an-app/whatsapp-use-case)). Rien ne garantit donc que la page de confidentialité suffise.
     - Google, aide de la console : accueil, confidentialité et conditions « required for all external production apps » ([page](https://support.google.com/cloud/answer/15549049)). Google, vérification de la marque : conditions « optional » ([page](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification)).
     - Google Play : seule la confidentialité est exigée dans la [page](https://support.google.com/googleplay/android-developer/answer/9859455) lue.
     - Seul l'écran de chaque console tranchera. Recommandation : une page courte, prête avant le 021-z, car le mode Live peut être nécessaire pour recevoir « Je confirme ». **Décision du porteur** ; pas de fiche créée.
  4. **Liens des messages en recette : relier `rendo.ma` à `rendo-recette`**, du 021-z jusqu'à la bascule du 028. L'adresse est écrite dans les modèles : l'autre voie serait de déposer des modèles propres à la recette, donc de ne pas essayer les vrais. `SITE_URL` et `BETTER_AUTH_URL` restent absents en recette : la garde n'est pas concernée, et seuls les liens des messages passent par le domaine. À la bascule, retirer le domaine de la recette **avant** de l'ajouter au site `rendo`. Non essayé ; Render ne documente pas ce déplacement.
  5. **Bloc `rendo-recette-jobs`, commentaires de `render.yaml` et message de `job-environment.ts` : au 021-z**, dont la fiche est complétée (« Préparer la recette »). La double saisie des clés WhatsApp est gardée : rien n'est changé avant un essai.
  6. **Marqueur de production : un second contrôle, oui.** Sans `SEARCH_INDEXING=1`, le site refuse de se construire et de démarrer si `SITE_URL` ou `BETTER_AUTH_URL` désigne le domaine du produit (avec ou sans `www`), ou si Render sert la branche `main` (`RENDER=true` et `RENDER_GIT_BRANCH=main`). La tâche planifiée applique la seconde règle. L'erreur nomme seulement le réglage manquant. **Compatible avec le point 4** : la recette suit `develop` et n'a aucun des deux réglages d'adresse ; le domaine qui lui est relié n'entre pas dans le contrôle. Poste, CI et tests ne changent pas. Code dans la fiche **BUG-042** (branche `fix/BUG-040-durcissement-entrees-serveur`), à fusionner avant le 028.
- 2026-12-24, architecte, réponses à la passe « revue + QA » :
  1. **Jeu de démonstration de la recette : `NODE_ENV` vidée pour cette seule commande** (021-z corrigé). La QA a raison : la commande écrite avant aurait été refusée si `NODE_ENV` vaut `production`, valeur que Render pose hors construction.
     - *Comparaison avec aujourd'hui* : le jeu tourne dans `buildCommand`, où `NODE_ENV` n'existe pas ; seul `DEMO_DATA=allowed` l'autorise. La nouvelle commande garde exactement cette protection, ni plus ni moins.
     - *Production* : `render.production.yaml` ne lance pas le jeu et ne pose pas `DEMO_DATA` (un test l'impose) ; la garde du 028-a refuse `DEMO_DATA` en production. Restait un cas : lancer cette commande à la main sur le service de production après y avoir posé `DEMO_DATA`. Le 021-z ajoute donc deux refus dans `seed.ts` : `SEARCH_INDEXING=1` et branche `main`. **Limite** : depuis un poste, avec l'adresse de la base de production dans `DATABASE_URL`, rien ne l'empêche, comme aujourd'hui.
     - *Écarté* : le laisser dans `buildCommand`, car il passerait avant les migrations et échouerait dès qu'il utilise une nouvelle colonne ; ne plus le recharger, car ses évolutions n'arriveraient plus en recette.
  2. **Base de la recette : on change l'offre de la base existante**, sans la recréer. Recréation seulement si elle a été supprimée (30 jours, puis 14 jours de grâce). `docs/deploiement.md` accordé.
  3. **Réglages laissés vides à la création du Blueprint : non vérifié.** Ni la [référence du Blueprint](https://render.com/docs/blueprint-spec) (lue le 2026-12-24) ni une recherche ne le disent. Marche à suivre en cas de refus : `docs/deploiement.md`, 4.6.
- 2026-12-24, architecte (retouche validée par le chef de projet) : CA5 bis ajouté, Google signant une nouvelle appli avec trois clés (relevé du 026-a, à revérifier le jour du ticket). Dans l'ordre de production, `ANDROID_CERT_SHA256` se pose avec l'empreinte du porteur et celles de Google déjà obtenues au test interne ; le test fermé (026) vient après la mise en production.
- 2026-12-24, architecte : reprend le CA4 du 028, le CA4 du 012 et le CA1 du 021-z (partie écrite). La vérification faite « le jour du ticket » est à relire si les comptes s'ouvrent plusieurs semaines plus tard.

## Réalisation (devops, 24/12/2026)
Nouveau chapitre « Ouvrir les comptes, dans l'ordre » dans `docs/deploiement.md` : tableau d'entrée, Resend, Meta, LiveKit, production, droits et révocation des clés. « Passer la recette en payant » complétée (coût, ordre, vérification, retour en arrière). `ANDROID_CERT_SHA256` corrigée à chaque endroit.

### Fichiers modifiés
- `docs/deploiement.md`
- cette fiche

### Comment tester
Documentation seulement : aucun test ni build lancé, aucune étape essayée sur un vrai compte. Contrôlé par recherche dans le dépôt (hors `docs/` et fichiers `.env*`) : chaque variable, les quatre commandes `wa:*`, les services Render et les deux adresses de webhook. Adresses des sources ouvertes le 2026-12-24, sauf l'aide Meta sur la vérification d'entreprise. La commande qui tire `WHATSAPP_VERIFY_TOKEN` a été lancée (64 caractères) ; les appels à l'API de Meta, non.

### Lignes à ajouter par le porteur dans `.env.example`
Le devops n'a pas ouvert ce fichier : ne pas ajouter une ligne déjà présente.
```
EMAIL_MODE=
EMAIL_FROM=
RESEND_API_KEY=
# DEMO_DATA=allowed
# SEARCH_INDEXING=1
```

### Écart avec le périmètre
**Ordre de la production.** La fiche place le Blueprint avant Resend, Meta, LiveKit et Google. Or la garde du 028-a refuse de construire le site sans leurs clés, et Render ne demande les réglages `sync: false` qu'à la création. Ordre écrit : domaine, valeurs des quatre comptes, Blueprint, DNS du site, puis webhooks et publication Google, Android, alerte. À valider par l'architecte.

### Non vérifié
- Délai et pièces demandées pour un `.ma`.
- Numéro de test Meta : gratuité des messages et limite de 5 destinataires.
- Libellé de l'option « sans expiration » du jeton Meta ; utilité de la permission `business_management`.
- Délai de la vérification d'entreprise (14 jours ouvrés) et des modèles (24 h) : lus par recherche, pas sur la page.
- Grille de prix de Meta pour le Maroc : chiffre d'un intermédiaire, repris de l'ADR 004.
- Render : retour d'une offre payante à l'offre gratuite.
- LiveKit : chemin exact pour supprimer une clé.

### Points d'attention pour la revue
1. **Blueprint de la recette** : son retour sur `develop` est prévu au 028, mais le passage en payant (avant le 021-z) en dépend. À avancer.
2. **Bloc `rendo-recette-jobs` de `render.yaml`**, à reprendre au passage en payant : `plan: starter` au lieu de `0.5c-512mb`, `VIDEO_VISIBLE` absent, `WHATSAPP_MODE` écrit `fake`.
3. **Mode Live de Meta** : une adresse de conditions d'utilisation est exigée, la page n'existe pas. Ticket à ouvrir.
4. **Liens des messages en recette** : ils ouvrent `rendo.ma`. Proposition dans « Points à trancher », non essayée.
5. **Double saisie des clés WhatsApp** : la tâche pourrait les reprendre du site par `fromService`, comme `BETTER_AUTH_SECRET`. Hors des fichiers autorisés ici.

## Revue + QA (24/12/2026)

**Verdict : vert**, au second passage du 24/12/2026. Le premier demandait des corrections ; l'architecte a répondu à chaque point (« Décisions »).

### Second passage
- **Jeu de démonstration** : ✅ `NODE_ENV= node scripts/seed.mjs` essayée sur le poste avec `RENDER=true` et une base injoignable, le terminal ayant `NODE_ENV=production`. Avec `DEMO_DATA=allowed`, la garde laisse passer (l'échec vient ensuite de la connexion à la base) ; sans, refus. Sans vider `NODE_ENV` : refus, donc la remarque du premier passage était juste.
- **Production** : ✅ `render.production.yaml` ne lance pas le jeu et ne pose pas `DEMO_DATA` ; `tests/render-production-blueprint.test.ts` l'impose, et la garde du 028-a refuse `DEMO_DATA`. Le code actuel laisse encore passer la commande avec `DEMO_DATA=allowed`, `SEARCH_INDEXING=1` et la branche `main` (essayé) : les deux refus demandés au 021-z sont donc **nécessaires**, dans la même PR que la commande.
- **Base de la recette** : ✅ « Points à trancher », « Passer la recette en payant » et 021-z disent la même chose.
- **Tiret provisoire** : ✅ par lecture. `CNDP_RECEIPT` doit commencer par une lettre ou un chiffre : `-` est écarté, ligne masquée. `ANDROID_CERT_SHA256` : `-` n'est pas une empreinte, `assetlinks.json` répond 404. Aucun des deux ne bloque la construction ni le démarrage ; un avertissement au journal.
- **Marqueur de production** : suivi par le BUG-042, hors de ce ticket.
- Correction de la QA : dans la fiche 021-z, le paragraphe `seed.ts` coupait la liste de `render.yaml` ; déplacé après.

### Suite complète
Sans objet : documentation seule, aucun test ni build lancé.

### Critères d'acceptation
- CA1, CA2 : ✅ par lecture suivie, après les corrections ci-dessous.
- CA3 : ✅ sources et dates présentes, points incertains marqués. Pages de Render relues par la QA (variables, déploiements, base, Blueprint, domaines) ; les autres ne l'ont pas été.
- CA4 : ✅ domaine avant les modèles ; dépenses signalées avant l'action (recette et production).
- CA5 : ✅ variables, commandes `wa:*`, services et adresses de webhook retrouvés dans le code, `render.yaml` et `render.production.yaml` ; codes 401 et 403, motifs d'échec des e-mails et version `v27.0` de l'API aussi.
- CA5 bis : ✅ quatre empreintes partout, renvoi à la partie 3 de `docs/play-store/pas-a-pas.md`.
- CA6 : ✅ ni secret, ni chemin du poste, ni donnée personnelle.

### Remarques du premier passage (toutes traitées, sauf la dernière, laissée au 021-z)
Bloquant :
- (aucun)

Important :
- **Jeu de démonstration en `preDeployCommand`** (021-z, « Préparer la recette » ; repris dans « Passer la recette en payant »). `packages/db/src/seed.ts` refuse `NODE_ENV=production`, même avec `DEMO_DATA=allowed`. Render pose cette valeur hors construction (« runtime only », https://render.com/docs/environment-variables, lu le 2026-12-24) et ne dit rien du cas précis de `preDeployCommand`. La commande échouerait donc probablement, et chaque déploiement de la recette avec elle. Au choix de l'architecte : laisser le jeu dans `buildCommand` (mais avant les migrations), vider `NODE_ENV` pour cette seule commande (`DEMO_DATA` reste exigé), ou ne plus le recharger. Avertissement ajouté dans la fiche 021-z.
- **Second contrôle du marqueur de production** (« Décisions », point 6) : aucune fiche `BUG` trouvée dans ce worktree. À créer, car elle doit être fusionnée avant le 028.

Mineur :
- **Réglages laissés vides à la création du Blueprint** (4.6 : `CNDP_RECEIPT`, `ANDROID_CERT_SHA256`) : la documentation lue ne dit pas si Render l'accepte.
- « Points à trancher » demande encore s'il faut passer la base gratuite en payant ou la recréer, alors que le 021-z change l'offre de la base existante. À clore.
- Commentaire de `message-templates-api.ts` : `hello_world` y est dit fourni « avec chaque compte », à vérifier au 021-z.

### Petites corrections faites par la QA (commit séparé)
Dans `docs/deploiement.md` :
- 4.3 : relever le *Phone number ID* et le compte du numéro **dédié**, pas ceux du numéro de test, et attribuer ce compte à l'utilisateur système ; relever l'*App secret* de la seconde appli (demandé au 4.6 sans être cité) ; `wa:hello` peut être refusé en production.
- 4.1 : ne contredit plus le 2.0 (domaine relié d'abord à la recette). Renvois ajoutés dans la vue d'ensemble.
- Coût de la recette : disque de 15 Go par défaut si la base est recréée.

### Contre-épreuves
Sans objet.

### Non vérifié
- Aucune étape faite sur un vrai compte ; pages de Meta, Google, LiveKit et Resend non relues par la QA.
- `hello_world` réservé aux numéros de test : pas trouvé dans les pages de Meta consultées.
- Valeur de `NODE_ENV` pendant `preDeployCommand` : non documentée. La commande retenue convient dans les deux cas ; non essayée chez Render.

## Recette PO (JJ/MM/AAAA)

## PR

PR #134. Aucune capture (documentation seule).
