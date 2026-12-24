# Ticket 021-y — Modèles WhatsApp décrits dans le dépôt, commandes de dépôt et d'état

- **Statut** : terminé, PR #124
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
- [x] CA1 : pour chaque modèle de rappel et d'annulation, le texte assemblé avec les exemples est **identique** à `buildReminderMessage` ou `buildCancelledByProMessage`, en `fr` et `ar`. Seule différence permise : les étoiles de gras autour de la date et de l'heure, retirées par le test.
- [x] CA2 : variables nommées, mêmes noms que ceux envoyés par `send-due-reminders.ts` (`pro_name`, `date`, `time`, `manage_token`) ; un test échoue si l'un des deux change seul.
- [x] CA3 : règles de Meta vérifiées par test : aucune variable en début ni en fin de corps, ni deux qui se touchent ; corps de 1 024 caractères au plus, pied de 60 sans variable, bouton de 25.
- [x] CA4 : boutons dans l'ordre « Je confirme », « J'annule », puis « Rejoindre la visio » en position 2, base d'adresse fixe `https://rendo.ma/visio/` ; libellés reconnus par `readReminderReplyButton`.
- [x] CA5 : espaces insécables du français gardées dans la sortie.
- [x] CA6 : `code_connexion` correspond à l'envoi existant : code en première position du corps, bouton d'index 0 ; nom pris dans `WHATSAPP_LOGIN_CODE_TEMPLATE` de `@rdv/domain`. Son texte est imposé par Meta : aucun texte écrit ici.
- [x] CA7 : `submit` montre ce qui sera déposé et demande une confirmation explicite ; un modèle déjà présent n'est pas redéposé ; `status` donne nom, langue, état et motif de refus.
- [x] CA8 : `WHATSAPP_WABA_ID` et `WHATSAPP_TOKEN` lus dans l'environnement du terminal, jamais écrits dans un fichier ni affichés ; variable absente → son nom, sans valeur. `print` marche sans aucune variable.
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

## Réalisation (développeur, 24/12/2026)
Les huit versions sont construites sur les clés `whatsapp.*` ; les quatre commandes les impriment, les déposent, lisent leur état et envoient `hello_world`. Aucun appel réel à Meta n'a été fait.

### Fichiers modifiés
- `packages/i18n/src/whatsapp-templates.ts` (+ test), `index.ts` : définitions, au format JSON de Meta.
- `packages/integrations/src/whatsapp/message-templates-api.ts` (+ test), `index.ts` : dépôt, lecture par pages, `hello_world`, erreurs affichables.
- `apps/jobs/src/whatsapp-templates-command.ts` (+ test), `apps/jobs/scripts/whatsapp-templates.mjs`, `apps/jobs/package.json` : commandes.
- `apps/jobs/src/whatsapp-templates-sent-variables.test.ts` : CA2, lance le vrai `sendDueReminders` avec une fausse base et compare ce qui part au modèle.
- `docs/deploiement.md`, « Modèles WhatsApp ».

### Comment tester
- `pnpm --filter @rdv/jobs test whatsapp-templates`, puis les suites de `@rdv/i18n` et `@rdv/integrations`.
- Recette PO : `pnpm --silent --filter @rdv/jobs wa:templates:print`, sans aucune variable, à comparer à `messages-whatsapp.md`, partie 3.
- Sans variable, `submit`, `status` et `wa:hello` nomment ce qui manque et sortent en code 1. **Ne pas les lancer avec de vraies clés avant le 021-z.**

### Vérifications
- Verts : `format:check`, `lint`, `typecheck`, `build` ; 2 287 tests sans base (racine 94, domain 580, i18n 237, integrations 187, jobs 56, web 1 133).
- **Pas lancés, Docker étant éteint** : les tests d'intégration (45 fichiers `*.int.test.ts`), tous les tests de `@rdv/db` (sa préparation ouvre la base, même pour les tests unitaires) et `pnpm test:e2e`. `pnpm check` n'a donc pas tourné d'un bloc : **CA9 reste à confirmer** par la QA ou la CI.
- Contre-épreuves (annulées ensuite) : dans `send-due-reminders.ts`, renommer `manage_token` fait échouer 4 tests, déplacer le bouton de la visio en fait échouer 2.
- Essayé dans un terminal : `print` sans variable ; `submit`, `status` et `wa:hello` sans variable, puis avec un argument (`status`) ou sans clavier (`wa:hello`), tous arrêtés avant tout appel réseau.

### Points d'attention pour la revue
- **Documentation Meta relue le 2026-12-24** (liens en tête des fichiers) : `parameter_format` et `body_text_named_params` ; exemple d'un bouton « lien » = la fin de l'adresse seule ; modèle d'authentification. La page des composants donne 40 caractères par bouton ; le test garde les 25 de la fiche, plus stricts. Le champ `rejected_reason` est documenté, pas la liste de ses valeurs : le motif est affiché tel quel.
- **Bouton « Copier le code »** : libellé non envoyé, Meta met le sien dans la langue du modèle (CA6 : aucun texte écrit ici). À voir dans l'aperçu au 027-z.
- **CA6, côté envoi** : le code dans le corps et le bouton d'index 0 sont vérifiés par `whatsapp-code.int.test.ts`, déjà existant ; `apps/jobs` ne peut pas importer `apps/web`, donc aucun test ne compare directement les deux.
- **`wa:hello` demande le numéro à l'écran** au lieu de le prendre en argument : pnpm recopie les arguments au lancement, le numéro serait apparu en clair. Tout argument est refusé, sans être recopié.
- **`.env.local` n'est pas lu**, contrairement à `run-job.mjs` (CA8). Rien à ajouter dans `.env.example`.
- **`submit` compare le nom et la langue, pas le contenu** : un modèle déjà déposé avec un ancien texte n'est pas signalé.
- **Texte des refus de Meta** affiché avec jeton et identifiant du compte masqués ; jamais recopié pour un problème d'accès ni pour `wa:hello`, car Meta peut y citer le jeton ou le destinataire.

## Revue + QA (24/12/2026)

**Verdict : vert**, sous réserve de la CI de la PR pour l'intégration et l'e2e (CA9). Aucun défaut bloquant ni important.

### Suite
- Verts : `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build` ; 2 291 tests sans base (racine 94, domain 580, i18n 237, integrations 187, jobs 58, web 1 135), 0 échec.
- **Pas lancés, Docker étant éteint** : `*.int.test.ts`, tests de `@rdv/db`, `pnpm test:e2e`. Ils tournent dans la CI de la PR, suivie par le chef de projet.

### Critères d'acceptation
- CA1 : ✅ `whatsapp-templates.test.ts`, fr et ar ; sortie de `print` relue face à `messages-whatsapp.md`, partie 3.
- CA2 : ✅ `whatsapp-templates-sent-variables.test.ts` lance le vrai `sendDueReminders` : noms, date, heure, position du bouton.
- CA3 : ✅ testé sur les six modèles à texte.
- CA4 : ✅ ordre, position 2, adresse, libellés reconnus par `readReminderReplyButton`.
- CA5 : ✅ testé dans la définition, la sortie de `print` et la requête.
- CA6 : ✅ l'envoi est désormais comparé au modèle (test ajouté).
- CA7 : ✅ rien ne part sans les deux variables **et** « oui » ; entrée fermée ou autre réponse : annulé.
- CA8 : ✅ jeton et identifiants cherchés dans la sortie de chaque test des commandes ; essayé dans un terminal : `print` sans variable, les trois autres nomment ce qui manque et sortent en code 1.
- CA9 : ⚠️ module sans import de la base et aucun workflow ne lance `wa:*` (testé) ; `pnpm check` d'un bloc et `pnpm test:e2e` à confirmer par la CI.

### Conditions de vérification
- Hors ligne, réseau lent, modèle absent, en attente ou refusé, longueurs maximales, fr et ar : ✅ par test. Thème, police, petit écran : sans objet (aucun écran).

### Revue de code
Bloquant : aucun. Important : aucun. Mineur, corrigés ci-dessous :
- `submit` disait « déjà chez Meta » sans voir qu'un ancien texte y était resté ; après une correction de l'arabe, l'écart serait passé inaperçu.
- Le test du CA9 ne lisait que `ci.yml`, pas `release.yml`.

### Corrections et tests ajoutés par la QA (commits séparés)
- `apps/web/src/auth-code/whatsapp-code-template.test.ts` : lance le vrai `sendCode` avec une fausse base et le compare au modèle (nom, langue, code en première position, bouton d'index 0). `apps/web` a le droit d'importer les trois paquets : aucune règle d'import touchée.
- `submit` signale un modèle déjà déposé dont les textes ou les boutons diffèrent, sans le redéposer ni changer son code de sortie. Le code de connexion n'est pas comparé (texte de Meta). Deux tests ; ligne ajoutée dans `docs/deploiement.md`.
- Le test du CA9 lit tous les workflows.

### Contre-épreuves
Neuf mutations, toutes détectées puis annulées (`git status` vide) :
- envoi du code : bouton d'index 1 ; variable nommée ;
- modèles : composant du code modifié ; corps finissant par une variable ; bouton « Je confirme » retiré ;
- commandes : confirmation ignorée ; comparaison du contenu neutralisée ; numéro non masqué ;
- client Graph : jeton et identifiant non masqués.

### Non vérifié
- Tout ce qui dépend de Meta (aucun appel réel) : acceptation des modèles, aperçu du bouton « Copier le code », espaces insécables gardées (021-z, 027-z).
- **Forme des `components` rendus par Meta** : la comparaison suppose les textes rendus tels que déposés. Si Meta les réécrit, `submit` affichera un avertissement à tort, sans autre effet. À regarder au premier `submit` relancé (021-z).
- Documentation de Meta non relue par la QA : les champs reposent sur la lecture du développeur du 2026-12-24.
- Arabe non relu par un locuteur natif (021-z).

## Recette PO (24/12/2026)

**Verdict : acceptée**, sur dossier : sortie de `wa:templates:print` comparée à la fiche 021-c (« Textes exacts »), à `messages-whatsapp.md` (parties 2, 3 et 5), aux clés `whatsapp.*` et, pour le code, à S-067 (fiches 027-a et 027-z). Rien n'a été vu chez Meta ni sur un téléphone.

| Modèle (`fr` et `ar`) | Catégorie | Constat |
|---|---|---|
| `rappel_sur_place` | `UTILITY` | Corps, pied et deux boutons identiques aux textes fixés ; date et heure en gras ; rien sur le lieu. |
| `rappel_visio` | `UTILITY` | Même corps, plus la phrase sur la visio à sa place ; troisième bouton vers `https://rendo.ma/visio/{{1}}`. |
| `annulation_par_le_professionnel` | `UTILITY` | Corps et pied identiques ; ni bouton ni lien, comme décidé. |
| `code_connexion` | `AUTHENTICATION` | Options de S-067 : recommandation de sécurité, 5 minutes (validité réelle du code), « Copier le code ». Aucun texte de notre part. |

- **Détails de langue** : espaces insécables U+00A0 présentes en français avant « : », dans les guillemets et dans « 16 h 00 » (S-043) ; damma gardée sur « أُلغي الموعد » (S-042).
- **Exemples** : conviennent. Nom fictif (Nadia Tazi / نادية التازي), le 16 décembre 2026 est bien un mercredi, heure avec « heure du Maroc, GMT » dans les deux langues, jetons inventés de 22 caractères comme les vrais. Aucun nom de client (S-041).

**Reste à faire dans les tickets existants, sans bloquer celui-ci** (aucun nouveau ticket) :
- 021-z, avant le dépôt : relecture de l'arabe par un locuteur natif, achat de `rendo.ma` ; après : insécables vérifiées sur le téléphone, catégorie « utilitaire » gardée par Meta.
- 027-z : relever le texte imposé par Meta pour `code_connexion` en `fr` et `ar`.

Aucune question au porteur.

## PR

PR #124 vers `develop`, ouverte le 2026-12-24. Fusion quand la CI est verte (décision 48).
