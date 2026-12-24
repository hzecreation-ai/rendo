# Ticket 021-y — Modèles WhatsApp décrits dans le dépôt, commandes de dépôt et d'état

- **Statut** : en cours
- **Taille** : M
- **Étape** : 5 — Les rappels WhatsApp et l'annulation
- **Ticket parent** : 021
- **Dépendances** : aucune
- **Besoins** : périmètre point 4 ; architecture parties 4 (dépendances entre modules), 8.1 ; ADR 004
- **Recette PO** : requise (sur dossier : sortie de la commande d'impression, comparée aux textes fixés)
- **Branche** : `feature/021-y-modeles-whatsapp-dans-le-depot`

## Besoin (porteur)
« Le rappel part tout seul par WhatsApp, avec "je confirme / j'annule" » (décision 16.4). Meta doit accepter huit versions (quatre modèles, en `fr` et `ar`), en recette puis à nouveau sur le compte de production.

## Objectif
Les quatre modèles sont décrits une seule fois, à partir des textes de l'appli, contrôlés par des tests, et se déposent chez Meta par une commande lancée par le porteur.

## Périmètre
1. **Définitions** (données pures, bâties sur les clés `whatsapp.*`) : `rappel_sur_place`, `rappel_visio`, `annulation_par_le_professionnel` (catégorie `UTILITY`) ; `code_connexion` (`AUTHENTICATION`, recommandation de sécurité, expiration 5 minutes, bouton « Copier le code »). `fr` et `ar`.
2. **Client Graph API des modèles** : créer (`POST /{version}/{WABA-ID}/message_templates`) et lire l'état (`GET`, même adresse), `fetch` injectable.
3. **Commandes**, lancées à la main, jamais en CI :
   - `pnpm --filter @rdv/jobs wa:templates:print` : JSON de tous les modèles, sans secret ni réseau ;
   - `pnpm --filter @rdv/jobs wa:templates:submit` et `wa:templates:status` ;
   - `pnpm --filter @rdv/jobs wa:hello` : envoie le modèle `hello_world` de Meta au numéro donné, pour vérifier jeton et numéro avant l'acceptation des modèles.

## Fichiers concernés
`packages/integrations` n'a **pas le droit** d'importer `@rdv/i18n` (règle de lint, `tests/module-boundaries.test.ts`). D'où ce rangement, qui remplace celui du tri :
- `packages/i18n/src/whatsapp-templates.ts` et son `.test.ts` (nouveaux, à côté de `whatsapp-messages.ts`) ; `packages/i18n/src/index.ts`
- `packages/integrations/src/whatsapp/message-templates-api.ts` et son `.test.ts` (nouveaux ; reçoit une définition générique) ; `packages/integrations/src/index.ts`
- `apps/jobs/scripts/whatsapp-templates.mjs` (nouveau, sur le modèle de `apps/jobs/scripts/run-job.mjs`) ; `apps/jobs/package.json` ; code testable dans `apps/jobs/src/`
- `docs/deploiement.md` : une partie neuve « Modèles WhatsApp », usage des commandes
- À lire, sans le changer : `apps/jobs/src/send-due-reminders.ts` (variables réellement envoyées, `JOIN_VIDEO_BUTTON_INDEX = 2`), `packages/domain/src/reminders/reminder-delivery.ts` (`readReminderReplyButton`), `apps/web/src/auth-code/whatsapp-code-services.ts`, `docs/design/maquettes/messages-whatsapp.md`

## Critères d'acceptation
- [ ] CA1 : pour chaque modèle de rappel et d'annulation, le texte assemblé avec les exemples est **identique** à `buildReminderMessage` ou `buildCancelledByProMessage`, en `fr` et `ar`. Seule différence permise : les étoiles de gras autour de la date et de l'heure, retirées par le test.
- [ ] CA2 : variables nommées, mêmes noms que ceux envoyés par `send-due-reminders.ts` (`pro_name`, `date`, `time`, `manage_token`) ; un test échoue si l'un des deux change seul.
- [ ] CA3 : règles de Meta vérifiées par test : aucune variable en début ni en fin de corps, ni deux qui se touchent ; corps de 1 024 caractères au plus, pied de 60 sans variable, bouton de 25.
- [ ] CA4 : boutons dans l'ordre « Je confirme », « J'annule », puis « Rejoindre la visio » en position 2, base d'adresse fixe `https://rendo.ma/visio/` ; libellés reconnus par `readReminderReplyButton`.
- [ ] CA5 : espaces insécables du français gardées dans la sortie.
- [ ] CA6 : `code_connexion` correspond à l'envoi existant : code en première position du corps, bouton d'index 0 ; nom pris dans `WHATSAPP_LOGIN_CODE_TEMPLATE` de `@rdv/domain`. Son texte est imposé par Meta : aucun texte écrit ici.
- [ ] CA7 : `submit` montre ce qui sera déposé et demande une confirmation explicite ; un modèle déjà présent n'est pas redéposé ; `status` donne nom, langue, état et motif de refus.
- [ ] CA8 : `WHATSAPP_WABA_ID` et `WHATSAPP_TOKEN` lus dans l'environnement du terminal, jamais écrits dans un fichier ni affichés ; variable absente → son nom, sans valeur. `print` marche sans aucune variable.
- [ ] CA9 : aucune commande n'ouvre la base ni ne tourne en CI ; `pnpm check` et `pnpm test:e2e` verts.

## Tests attendus
Unitaires seulement, `fetch` simulé : CA1 à CA6 sur les définitions ; requêtes Graph exactes, erreurs de Meta et absence de jeton dans la sortie. Les champs exacts (`parameter_format`, exemples nommés, composants du modèle d'authentification) sont revérifiés dans la documentation Meta, date notée.

## Sécurité
- Le jeton ne passe jamais en argument de commande (il resterait dans l'historique du terminal).
- Numéro donné à `wa:hello` masqué dans la sortie.
- Exemples fictifs seulement : ceux de `messages-whatsapp.md`, partie 2, avec des jetons inventés.

## Changement visible
Non. Aucune capture. Aucun effet sur la recette à la fusion.

## Travail en parallèle
- `packages/integrations/src/index.ts` : aussi 012-a. `docs/deploiement.md` : aussi 012-a, 028-a, 028-c (parties distinctes).
- `apps/jobs` : 028-a y touche `job-environment.ts`, pas les mêmes fichiers.
- `cloud-api-whatsapp-client.test.ts` appartient à 027-y : ne pas le modifier ici.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : erreur claire des commandes
- [x] États vide, chargement, erreur : modèle absent, en attente, refusé
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : longueurs maximales
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)

## Textes exacts
Aucun nouveau : clés `whatsapp.*` existantes, fixées par le PO le 2026-12-16. Textes de repli si Meta refuse les espaces insécables : fiche 021-z, décision du 2026-12-16 ; ils ne sont **pas** appliqués ici.

## Hors périmètre
- Le dépôt réel, l'acceptation, les essais (021-z, 022-z, 027-z, 028). Le domaine `rendo.ma` doit être acheté **avant** le dépôt.
- Tout changement des messages envoyés.

## Questions au porteur
Aucune nouvelle.

## Décisions
- 2026-12-24, architecte : définitions dans `packages/i18n`, réseau dans `packages/integrations`, assemblage dans `apps/jobs`. Documentation lue ce jour : https://developers.facebook.com/documentation/business-messaging/whatsapp/reference/whatsapp-business-account/template-api et https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/authentication-templates/copy-code-button-authentication-templates/

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
