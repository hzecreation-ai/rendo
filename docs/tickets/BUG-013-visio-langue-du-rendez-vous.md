# BUG-013 — L'écran de visio `/visio/{jeton}` ne s'ouvre pas dans la langue du rendez-vous

- **Statut** : à corriger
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

## Tests

## Comment tester
- Test ciblé : `pnpm test:e2e visio.spec.ts --project=chromium-desktop-views-off` (test BUG-013 réactivé).
- Sur l'appareil de test : téléphone en français, rendez-vous réservé en arabe, ouvrir « Rejoindre la visio » depuis le rappel.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
