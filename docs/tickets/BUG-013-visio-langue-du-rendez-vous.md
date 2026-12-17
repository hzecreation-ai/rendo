# BUG-013 — L'écran de visio `/visio/{jeton}` ne s'ouvre pas dans la langue du rendez-vous

- **Statut** : corrigé — fusionné dans develop (2026-12-17, PR #61)
- **Gravité** : mineure (visio encore cachée par l'interrupteur `VIDEO_VISIBLE` ; à corriger avant de l'allumer, ticket 022-z)
- **Trouvé le** : 17/12/2026, par QA du ticket 022-c (lecture de code, signalé aussi par le développeur)
- **Tickets liés** : 022-c (écran C5), 021-e (relais de la langue du rendez-vous pour C4), 022-d (bouton « Rejoindre la visio » du rappel), 022-z
- **Branche** : `fix/BUG-013-visio-langue-du-rendez-vous`

## Étapes pour reproduire
1. Un rendez-vous en visio réservé en arabe (rappel envoyé en arabe), lien `JOIN_VIDEO` valable.
2. Le client, sans cookie de langue, ouvre le lien dans un navigateur réglé en français (cas courant : téléphone en français, échanges en arabe).
3. Regarder la langue de la page.

## Attendu
Comme pour C4 (`/rdv/{jeton}`, ticket 021-e) : sans choix du client (cookie), la page s'ouvre dans la langue du rendez-vous, celle du rappel qu'il vient de toucher.

## Obtenu
La page suit le cookie puis la langue du navigateur : elle s'ouvre en français. Lecture de code, non reproduit à l'écran : le relais `apps/web/src/proxy.ts` ne traite que `/rdv/` (`config.matcher` : `/pro`, `/pro/:path*`, `/rdv/:path*`).

## Piste
Étendre le relais de la langue du rendez-vous à `/visio/{jeton}` avec l'usage `JOIN_VIDEO` (`findAccessLinkAppointment(db, tokenHash, "JOIN_VIDEO", now)`), et `withAppointmentLocale` qui reconnaît aussi ce chemin ; ajouter `/visio/:path*` au `matcher`. Le jeton n'est écrit dans aucun journal.

Test reproducteur désactivé : `e2e/tests/visio.spec.ts`, « BUG-013 : sans cookie, la page s'ouvre dans la langue du rendez-vous » (`test.fixme`) ; à réactiver avec la correction.

## Correction
17/12/2026. Le relais de la langue du rendez-vous couvre maintenant `/visio/{jeton}`, comme le proposait la piste :
- `i18n/appointment-locale-header.ts` : `manageTokenFromPath` devient `appointmentLinkFromPath`, qui rend le jeton **et l'usage attendu** du lien (`/rdv/{jeton}` → `MANAGE`, `/visio/{jeton}` → `JOIN_VIDEO`, avec ou sans barre finale ; tout autre chemin → rien). `withAppointmentLocale` passe ce couple à la recherche.
- `proxy.ts` : le relais traite `/rdv/` et `/visio/` (`withLinkLocale`) ; la recherche lit le lien de l'usage de la page (`findAccessLinkAppointment(db, tokenHash, purpose, now)`), le même que celui qu'utilise la page C5 (`getVideoLinkAppointment`). `/visio/:path*` ajouté au `matcher`. Le jeton n'est écrit dans aucun journal.
- Inchangé : le cookie de langue l'emporte toujours ; l'en-tête interne envoyé par un navigateur est toujours effacé ; lien inconnu, expiré ou d'un autre usage (un lien `MANAGE` sur `/visio/`) : pas d'en-tête, la page suit le navigateur. L'adresse du professionnel `/pro/rendez-vous/{id}/visio` n'est pas concernée (elle passe par la branche `/pro`).
- Aucun texte visible ajouté ; aucun fichier de la salle de visio touché.

## Tests
- Unitaires (`appointment-locale-header.test.ts`, 19 tests) : chemins de C4 et de C5 avec leur usage, chemins refusés (dont `/visio/{jeton}/autre` et `/pro/rendez-vous/…/visio`) ; C5 sans cookie → recherche `JOIN_VIDEO` et en-tête posé ; C5 avec cookie → rien lu, en-tête forgé effacé.
- e2e : test reproducteur réactivé (`visio.spec.ts`, « BUG-013 : sans cookie, la page s'ouvre dans la langue du rendez-vous », `test.fixme` → `test`), vert sur `chromium-phone-views-off` et `chromium-desktop-views-off` (sauté sur WebKit comme tout le bloc C5). Tests de langue de C4 (`votre-rendez-vous.spec.ts`, S-044) toujours verts sur les quatre projets.
- `pnpm check` vert : 1 602 tests unitaires et d'intégration.
- Non fait sur ce poste : la passe complète de `visio.spec.ts` (la salle LiveKit ne s'ouvre pas sous Windows ; une première tentative a été coupée par la base partagée, les suivantes n'ont pas démarré : `prisma migrate deploy` répondait P1001 alors que la base acceptait les connexions de Node). À confirmer par la CI Linux.

## Comment tester
- Test ciblé : `pnpm test:e2e visio.spec.ts --project=chromium-desktop-views-off` (test BUG-013 réactivé).
- Sur l'appareil de test : téléphone en français, rendez-vous réservé en arabe, ouvrir « Rejoindre la visio » depuis le rappel.

## Fichiers modifiés
- `apps/web/src/proxy.ts`
- `apps/web/src/i18n/appointment-locale-header.ts` et `appointment-locale-header.test.ts`
- `apps/web/src/i18n/request.ts` (commentaire seulement)
- `e2e/tests/visio.spec.ts` (test BUG-013 réactivé)

Points d'attention pour la revue : le relais passe désormais aussi sur chaque ouverture de `/visio/{jeton}` (une lecture en base de plus, comme pour C4, seulement sans cookie de langue). Non vérifié sur l'appareil de test (pas de changement de mise en page ; la visio reste cachée par `VIDEO_VISIBLE`).

## Revue + QA (17/12/2026)

**Verdict : vert**. Le relais pose la langue du rendez-vous sur `/visio/{jeton}` avec un lien `JOIN_VIDEO` valable seulement ; cookie, en-tête forgé et liens d'un autre usage restent sans effet ; correction courte et lisible.

### Suite complète
- Commande : `pnpm check`, puis e2e liés (`E2E_PORT=3281`).
- Sur ce poste : format, lint, types, build verts ; tests sans base verts (domain 478, i18n 145, integrations 125, jobs 16, web 472 + 7 nouveaux, dont les 19 de `appointment-locale-header.test.ts`). Tests d'intégration et e2e **non exécutables ici** : PostgreSQL du port 5433 injoignable depuis Windows (connexion TCP acceptée, aucune réponse ; `prisma migrate deploy` en P1001 au démarrage des e2e), base saine dans son conteneur (`pg_isready`). Rien n'a été arrêté ni redémarré.
- CI de la PR #61 (commit `9517ce5`) : `check`, `build`, `integration`, `e2e` 1/4 à 4/4 réussis, `captures-022c` sauté. Test BUG-013 passé sur `chromium-phone-views-off` et `chromium-desktop-views-off` (sauté sur WebKit comme tout le bloc C5) ; tests S-044 de C4 verts sur les quatre projets ; aucun échec ni test instable dans les journaux.

### Critères (attendu de la fiche)
- Sans cookie, `/visio/{jeton}` s'ouvre dans la langue du rendez-vous : ✅ e2e BUG-013 (CI) + unitaires.
- Le cookie de langue l'emporte toujours : ✅ unitaires (`appointment-locale-header.test.ts` et `proxy.test.ts` : aucune lecture en base avec un cookie valide).
- En-tête interne venu du navigateur effacé : ✅ unitaires, y compris sur `/visio/` avec un cookie et avec un lien inconnu.
- Lien d'un autre usage, expiré ou inconnu : ✅ rien n'est posé (`findAccessLinkAppointment` compare l'usage et l'échéance ; tests d'intégration de 021-e) ; un lien `MANAGE` sur `/visio/` ne peut pas donner la langue (usage passé tel quel, vérifié par `proxy.test.ts`). Un lien supprimé (compte du client supprimé) n'existe plus en base : même cas que « inconnu ».
- Pas de lecture en trop : ✅ le relais ne lit la base que sur `/rdv/{jeton}` et `/visio/{jeton}` sans cookie (deux requêtes, comme C4) ; `/pro…`, `/visio/{jeton}/autre`, `/api/visio/entree` : aucune lecture de lien (`proxy.test.ts`). Une ouverture de C5 sans cookie coûte donc deux lectures de plus, acceptable (même choix que S-044).

### Conditions de vérification
- Thème, police agrandie, petit écran : sans objet (aucune mise en page touchée). Arabe de droite à gauche : `lang="ar"` vérifié par l'e2e ; `dir` suit la même langue dans la mise en page racine.

### Revue de code
Bloquant :
- (aucun)
Important :
- (aucun)
Mineur :
- `apps/web/src/proxy.ts`, `lookupLinkLocale` : un professionnel qui a demandé la suppression de son compte voit sa page C5 répondre « lien plus valable », mais le relais donne encore la langue du rendez-vous (il ne lit pas `deletionRequestedAt`, contrairement à `findManagedAppointment`). Seule la langue de la page change, pour qui détient le jeton : rien n'est révélé. Comportement déjà présent pour C4 ; à laisser tel quel.
- Le relais n'était testé qu'au niveau de `withAppointmentLocale` : l'usage passé à la base et le `matcher` n'étaient couverts que par l'e2e (ajout de la QA ci-dessous).

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA (commit `test(BUG-013)`)
- `apps/web/src/proxy.test.ts` (12 tests, base simulée) : C5 sans cookie cherche un lien `JOIN_VIDEO` et transmet `ar` à la page ; C4 ne cherche qu'un lien `MANAGE` ; cookie → aucune lecture, en-tête forgé effacé ; lien inconnu → rien posé ; `/pro`, `/pro/rendez-vous/…/visio`, `/visio/{jeton}/autre` → aucune lecture de lien ; `config.matcher` couvre `/visio/{jeton}`, `/rdv/{jeton}`, `/pro/…`, pas `/demo-salma` ni `/api/visio/entree` (`unstable_doesMiddlewareMatch` de Next).

### Contre-épreuves
- Ligne `/visio/` retirée de `LINK_PATHS` → 3 tests de `appointment-locale-header.test.ts` rouges.
- Usage figé à `"MANAGE"` dans `lookupLinkLocale` → « C5 sans cookie : lien `JOIN_VIDEO` lu » rouge.
- `/visio/:path*` retiré du `matcher` → test du `matcher` rouge.
- Test e2e reproducteur sans le correctif : rouge (`lang` « fr »), contre-épreuve faite par la QA du 022-c le 17/12/2026 sur `develop` ; non refaite ici (base injoignable), la CI le montre vert avec le correctif.
- Tout annulé, `git diff` vide.

### Non vérifié
- Tests d'intégration et e2e sur ce poste (base injoignable) : appui sur la CI de la PR #61.
- Le commit de tests de la QA n'est pas passé par la CI (pas d'envoi) ; vert ici avec format, lint et types.
- Essai sur l'appareil de test (téléphone en français, rappel en arabe) : **non vérifié sur appareil** ; la visio reste cachée par `VIDEO_VISIBLE`.
