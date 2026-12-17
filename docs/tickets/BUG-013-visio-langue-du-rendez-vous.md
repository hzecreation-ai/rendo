# BUG-013 — L'écran de visio `/visio/{jeton}` ne s'ouvre pas dans la langue du rendez-vous

- **Statut** : en revue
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

## Revue + QA (JJ/MM/AAAA)
