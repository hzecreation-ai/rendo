# Ticket 028-c — Pas-à-pas des comptes, dans l'ordre

- **Statut** : en revue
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
  6. **Marqueur de production : un second contrôle, oui.** Sans `SEARCH_INDEXING=1`, le site refuse de se construire et de démarrer si `SITE_URL` ou `BETTER_AUTH_URL` désigne le domaine du produit (avec ou sans `www`), ou si Render sert la branche `main` (`RENDER=true` et `RENDER_GIT_BRANCH=main`). La tâche planifiée applique la seconde règle. L'erreur nomme seulement le réglage manquant. **Compatible avec le point 4** : la recette suit `develop` et n'a aucun des deux réglages d'adresse ; le domaine qui lui est relié n'entre pas dans le contrôle. Poste, CI et tests ne changent pas. Code dans une fiche `BUG` à part, à fusionner avant le 028.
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

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
