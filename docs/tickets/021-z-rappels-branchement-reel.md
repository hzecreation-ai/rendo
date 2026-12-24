# Ticket 021-z — Rendre visible les rappels : branchement réel de WhatsApp (Meta)

- **Statut** : à faire
- **Taille** : S
- **Étape** : 5 — Les rappels WhatsApp et l'annulation
- **Ticket parent** : 021
- **Dépendances** : 021-a à 021-f ; 021-y ; BUG-031 ; 005 ; nom du produit choisi par le porteur ; comptes Meta ouverts par le porteur (compte développeur, portefeuille d'entreprise, compte WhatsApp Business avec le numéro de test fourni par Meta) et clés saisies par lui dans la recette ; textes des modèles fixés par le PO
- **Besoins** : périmètre point 4 ; architecture parties 8.1, 12.2 (recette avec le numéro de test de Meta) ; ADR 004
- **Recette PO** : requise (messages reçus sur un vrai téléphone, en `fr` et `ar`)
- **Branche** : `feature/021-z-rappels-reels`

## Besoin (porteur)
« Le rappel part tout seul par WhatsApp, avec "je confirme / j'annule" » (décision 16.4) ; « WhatsApp : en direct avec Meta […] Le porteur ouvre lui-même les comptes » (décision 17.4).

## Objectif
En recette, les rappels et le message d'annulation partent vraiment sur WhatsApp, depuis le numéro de test de Meta, vers le téléphone du porteur ; ses appuis sur les boutons reviennent dans l'agenda. L'état des rappels devient visible dans l'agenda.

## Critères d'acceptation
*CA0 et CA0 bis ajoutés le 2026-12-24 (architecte, points relevés au 028-c). Ils forment une première PR, livrée en faux WhatsApp avant le branchement de Meta ; détail dans « Préparer la recette ».*
- [ ] CA0 : le Blueprint `rendo-recette` suit de nouveau `develop` (action du porteur), sans qu'aucun réglage du service n'ait disparu.
- [ ] CA0 bis : recette en payant (dépense validée par le porteur) ; tâche `rendo-recette-jobs` en ligne, un passage réussi toutes les 5 minutes, messages factices dans son journal ; migrations en `preDeployCommand`.
- [ ] CA1 : pas-à-pas du 028-c suivi par le porteur ; écarts avec la réalité de Meta corrigés dans `docs/deploiement.md` (date notée). *Rédaction **déplacée au 028-c** le 2026-12-24.*
- [ ] CA2 : modèles `rappel_sur_place` et `annulation_par_le_professionnel` déposés en `fr` et `ar` par les commandes du 021-y (catégorie utilitaire) et acceptés ; `rappel_visio` déposé aussi, utilisé seulement après le ticket 022-z. *Écriture des modèles et commandes **déplacées au 021-y** le 2026-12-24.*
- [ ] CA3 : `WHATSAPP_MODE=real` et `REMINDERS_VISIBLE=vrai` en recette ; le faux reste en local et en test.
- [ ] CA4 : essai réel noté dans le ticket, **avec le délai minimal de production (4 heures), sans réglage spécial** : le matin, le porteur réserve d'un coup quatre rendez-vous à 4 heures ou plus, avec son numéro (deux en `fr`, deux en `ar`) ; environ 3 heures plus tard arrive le rappel « une heure avant » de chacun ; sur l'un, « Je confirme » → confirmé dans l'agenda ; sur un autre, « J'annule » → annulé et créneau libre ; le professionnel annule un troisième → message d'annulation reçu (il part dans les 5 minutes, sans attendre). Heures de réservation et de réception notées.
- [ ] CA5 : le rappel de la veille est vérifié sur au moins un rendez-vous réservé plus de 24 h à l'avance.
- [ ] CA6 : compteurs d'usage : chaque message envoyé est compté pour le bon professionnel (vérifié en base).
- [ ] CA7 : limites notées dans « Réalisation » : nombre de destinataires autorisés avec le numéro de test, plafond de 250 personnes par 24 h, ce qui changera avec le vrai numéro (ticket 028).

## Préparer la recette (première PR, ajoutée le 2026-12-24)
Ordre : *Auto Sync* du Blueprint sur *No* → branche `develop` → comparer (`docs/deploiement.md`, « Blueprint de la recette à remettre sur `develop` ») → fusion de la PR → accord de dépense → *Manual sync*.

**`render.yaml`**
- Site `plan: 0.5c-512mb`, base `plan: 0.1c-256mb`, tâche décommentée en `plan: 0.5c-512mb` (au lieu de `starter`).
- `buildCommand` du site : installer et construire seulement. `preDeployCommand: cd packages/db && node_modules/.bin/prisma migrate deploy && NODE_ENV= node scripts/seed.mjs`. Pas `pnpm db:deploy`, écrit aujourd'hui dans l'en-tête : le pnpm de Render y est refusé (voir `render.production.yaml`). Le jeu de démonstration **reste rechargé en recette** : il ne crée aucun rappel, donc aucun envoi réel.
- **`NODE_ENV=` (vide), pour la seule commande du jeu** (architecte, 2026-12-24) : `runSeed` refuse `NODE_ENV=production`, que Render pose hors construction. La vider remet le jeu dans les conditions d'aujourd'hui, où il tourne pendant la construction, sans `NODE_ENV`. Ne jamais la vider pour tout le service. Raisons et protections : fiche 028-c, « Décisions ». Non essayé chez Render : si la commande échoue, le déploiement s'arrête et l'ancienne version reste en ligne.
- Tâche : ajouter `autoDeployTrigger: commit` et le même `buildFilter` que le site ; `VIDEO_VISIBLE` à `"false"`, passé à `"true"` au 022-z ; `WHATSAPP_MODE` à `fake`, passé à `real` par la seconde PR de ce ticket.
- Commentaires périmés à reprendre : en-tête (offre gratuite, étape 4, `preDeployCommand`) et bloc de la tâche (« EN ATTENTE »).

**`packages/db/src/seed.ts`**, dans la même PR, car la commande ci-dessus passe outre le premier refus : `assertDemoDataAllowed` refuse aussi, même avec `DEMO_DATA=allowed`, si `SEARCH_INDEXING` vaut `1` ou si `RENDER_GIT_BRANCH` vaut `main`. Le refus de `NODE_ENV=production` reste. Commentaire de la fonction à reprendre.

**`apps/jobs`** : l'erreur `MissingEnvironmentVariableError` (`job-environment.ts`) cite `render.yaml` et `rendo-recette-jobs`, même en production. Texte neutre à la place : « … manque ou est vide : la tâche ne démarre pas (BUG-022 ; à régler sur la tâche planifiée, voir docs/deploiement.md). » Même correction dans les commentaires d'`erase-deleted-accounts.ts` et de `scheduled-pass.ts`.

**Tests**
- `tests/render-blueprint.test.ts` : offres payantes, trois services à Francfort, `preDeployCommand` exacte, plus de migration dans `buildCommand`, `BETTER_AUTH_SECRET` de la tâche repris du site, `WHATSAPP_MODE` et `VIDEO_VISIBLE` admis en clair. Le test actuel compte une valeur par nom de réglage : l'adapter, car `COREPACK_ENABLE_DOWNLOAD_PROMPT` figure sur les deux services.
- `seed.test.ts` : `NODE_ENV` vide, chez Render, avec `DEMO_DATA=allowed` : chargé sur `develop`, refusé avec `SEARCH_INDEXING=1`, refusé sur `main` ; `DEMO_DATA` absent : refusé.
- `job-environment.test.ts` : le message ne nomme plus un service de la recette.

**Domaine** : `rendo.ma` et `www` reliés à `rendo-recette` avant le dépôt des modèles, sans poser `SITE_URL` ni `BETTER_AUTH_URL` (`docs/deploiement.md`, chapitre 2.0).

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent) : message lu sur le téléphone du porteur
- [x] Hors ligne / réseau lent : téléphone hors réseau à l'heure du rappel, puis de retour
- [x] États vide, chargement, erreur : numéro non autorisé → `FAILED` visible
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : vrai WhatsApp, vrai téléphone
- [x] Français et arabe (droite à gauche)

## Textes exacts
Ceux des modèles du ticket 021-c, relus par le PO avant la soumission à Meta.

## Hors périmètre
- Vérification de l'entreprise, numéro dédié, nom affiché, passage en production (ticket 028).
- Visio dans le rappel (ticket 022-z).

## Questions au porteur
Aucune nouvelle (le nom du produit doit être choisi avant ce ticket : décision 17.9).

## Décisions
- 2026-12-24, architecte (points du 028-c) : le passage de la recette en payant, le retour de son Blueprint sur `develop` et la reprise du bloc `rendo-recette-jobs` sont **rangés ici** (CA0, CA0 bis). Aucune fiche « Passer la recette en payant » n'a jamais été écrite, et ce ticket est le premier à en avoir besoin. Deux PR : recette payante en faux WhatsApp, puis passage en réel.
- 2026-12-24, architecte (tri `docs/revues/2026-12-24-tri-code-sans-comptes-architecte.md`) : les modèles et leurs commandes de dépôt passent au 021-y, le pas-à-pas au 028-c. Reste ici ce qui attend les comptes, dans cet ordre : domaine acheté ; recette passée en payant (tâche planifiée) ; comptes et clés Meta ; `wa:hello` ; relecture arabe native ; dépôt et acceptation ; réglages ; essais.
- 2026-12-16, PO (`docs/revues/2026-12-16-maquettes-etape-5-po.md`) : avant le dépôt chez Meta, (a) le domaine `rendo.ma` est acheté par le porteur et pointe vers le site (l'adresse est écrite dans les modèles ; la changer oblige à redéposer les six versions) — question posée au porteur ; (b) relire en entier la page Meta « Template review » (R14 : pas de variable en début ni en fin de corps) et noter la date ; (c) les modèles français sont déposés avec les espaces insécables U+00A0 (S-038, S-043) : vérifier sur le téléphone du porteur qu'elles sont gardées (aucune ligne ne commence par « : » ou « ») ; si Meta les retire ou refuse le modèle, changer le texte : « Voir votre rendez-vous : » → « Pour voir votre rendez-vous, ouvrez ce lien. », « « Rejoindre la visio » » → « *Rejoindre la visio* », avec les clés `whatsapp.*` du 021-c ; (d) arabe relu par un locuteur natif, dont le bouton « أُلغي الموعد ».
- 2026-12-14, PO : CA4 à reprendre — avec un délai minimal de réservation de 4 heures (ticket 003), on ne peut pas réserver « pour dans un peu plus d'une heure ». Soit l'essai se fait sur un rendez-vous pris au moins 4 h à l'avance (on attend le rappel d'une heure avant), soit le délai minimal est réduit **en recette seulement** par une variable d'environnement. Choix laissé à l'architecte ; la valeur de production reste 4 heures.
- 2026-12-14, architecte : contradiction levée en choisissant la première voie : l'essai se fait avec des rendez-vous pris au moins 4 heures à l'avance, réservés ensemble pour n'attendre qu'une fois (CA4 réécrit). **Aucune variable pour réduire le délai en recette** : la recette reste identique à la production, et aucun réglage d'essai ne risque de passer en production.
- 2026-12-14, PO : ticket placé à l'étape 5 (ordre revu) ; les démarches Meta du porteur sont à lancer dès que le nom du produit est choisi.
- 2026-12-18, PO (recette du ticket 036) : la **tâche planifiée** (service `cron` de `render.yaml`, encore en commentaire) doit être mise en ligne en recette avec ce ticket : sans elle, ni les rappels ni les messages d'annulation ne partent, et un compte supprimé (036) est fermé mais **jamais effacé**. Ajout au CA4 : après l'essai, un compte d'essai avec un rendez-vous à venir est supprimé depuis P11 ; le message d'annulation est reçu sur le téléphone du porteur et le compte est effacé dans l'heure (même adresse réinscrite = compte neuf ; heures notées). **Bloquant avant** : (1) de donner l'adresse `/suppression-compte` à Google Play (fiche du Play Store, ticket 026) ; (2) l'ouverture publique. Avant (1) aussi : réglage `CONTACT_EMAIL` saisi par le porteur dans Render (sinon la phrase « Écrivez-nous à … » disparaît et Google Play n'a plus de moyen de demande sans accès à l'appli).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
