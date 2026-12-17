# BUG-012 — Écran C4 « Votre rendez-vous » : titre de la page vide au contrôle d'accessibilité, après « Je confirme » ou « Oui, annuler » (tests instables en CI)

- **Statut** : en cours
- **Gravité** : mineure (tests de bout en bout instables en CI ; cause à établir : défaut visible du titre ou contrôle lancé trop tôt)
- **Trouvé le** : 17/12/2026, par la CI de `develop` (fusion de la PR #50, ticket 021-e) puis la CI de PR suivantes
- **Tickets liés** : 021-e (écran C4), 018 (fusionné juste avant)
- **Branche** : `fix/BUG-012-c4-titre-vide`

## Étapes pour reproduire
1. CI complète (`pnpm test:e2e`, quatre parties en parallèle).
2. `e2e/tests/votre-rendez-vous.spec.ts:139` « « Je confirme » : message de réussite… » ou `:158` « annulation en deux temps… ».
3. Après l'envoi, le test appelle `expectNoBlockingViolations` (axe).

## Attendu
Aucune violation bloquante d'axe : la page garde son titre « Votre rendez-vous · {nom} ».

## Obtenu
`expectNoBlockingViolations` (ligne 93) reçoit `["document-title : html"]` : titre de la page vide au moment du contrôle. Un seul test par exécution, projet variable :
- CI de `develop`, fusion de la PR #50 (exécution 50024739600) : ligne 139, `chromium-desktop` ;
- CI de PR suivantes : ligne 158 (appel ligne 186), `chromium-phone` puis `webkit-desktop`.

## Piste
À établir : vrai défaut (titre perdu pendant la navigation qui suit l'action serveur) ou test qui lance axe trop tôt.

## Correction

## Tests

## Comment tester
- Test ciblé : depuis `e2e/`, `E2E_PORT=3151 pnpm exec playwright test votre-rendez-vous --repeat-each=10`.
- Sur l'appareil de test : sans objet.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
