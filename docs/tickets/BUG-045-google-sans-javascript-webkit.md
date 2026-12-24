# BUG-045 — Test instable : « C6 avec Google, sans JavaScript » atteint parfois la vraie page de Google sous WebKit

- **Statut** : en revue
- **Gravité** : mineure (test seulement, le site fonctionne)
- **Trouvé le** : 24/12/2026, par la revue + QA du BUG-043
- **Tickets liés** : 027-g, BUG-043
- **Branche** : `fix/BUG-045-tests-intermittents` (avec BUG-046 et BUG-047)

## Étapes pour reproduire
`pnpm test:e2e compte-client-google.spec.ts -g "sans JavaScript" --project=webkit-phone-views-off --project=webkit-desktop-views-off --repeat-each=60 --workers=14`

## Attendu
La page de Google est toujours simulée : 120 sur 120, aucun appel au réseau.

## Obtenu
« Received: null » dans `landOnGoogle`, sous WebKit et avec un poste chargé (sans charge : 60 sur 60 sur les quatre projets) :
- branche du BUG-043 : 2 échecs sur 120 ;
- `develop` (2170f47) : 4 échecs sur 240. Le test et ses aides y sont identiques : l'échec ne vient pas du BUG-043.

Trace des deux échecs de la branche : le site répond bien (303 vers Google), mais la demande n'est pas interceptée. La vraie page de Google s'ouvre et refuse la clé factice du test.

## Piste
- Cause probable : sans JavaScript, Google est atteint par la redirection de l'envoi du formulaire, et WebKit la suit parfois sans passer par `page.route` (`e2e/tests/helpers/google.ts`).
- Correction proposée : dans ce test et dans son jumeau de P1 (`connexion-google.spec.ts`), intercepter l'envoi du formulaire et lire l'adresse de la réponse 303 sans la suivre. Rien ne part alors chez Google.
- Ne pas allonger le délai : la demande interceptée n'arrive jamais.

## Correction
Deux niveaux, sans délai allongé ni `retries` :
1. **Réseau fermé pour tous les tests** (la garantie) : `playwright.config.ts` envoie tout ce qui ne va pas à la machine vers un mandataire qui n'existe pas (`tests/support/closed-network.ts`). Une demande qui échappe à `page.route` échoue au lieu de sortir. Vaut aussi pour les contextes ouverts à la main, pour les serveurs des tests et pour la tâche planifiée lancée par les parcours complets.
2. **Sans JavaScript** : l'envoi du formulaire est intercepté, la vraie réponse 303 du site est lue sans être suivie (`submitGoogleFormWithoutScripts`). Le test ne dépend plus de l'interception d'une redirection.

**Autres specs Google** : le test jumeau de P1 avait le même défaut (les 6 échecs mesurés ci-dessous), il est corrigé. Les autres passent par JavaScript : c'est une navigation ordinaire, que `page.route` voit ; aucun échec observé. Le réseau fermé les couvre aussi.

Le site n'est pas modifié.

## Tests
`docs/tests.md`, partie 7.81. Sous WebKit (quatre projets), les deux tests « sans JavaScript » :

| | Lot de 120 (14 workers) | Lots de 240 (22 workers) |
|---|---|---|
| Avant | 120 verts | 234 verts, **6 échecs** (tous sur P1) |
| Après | non rejoué | **240 verts**, deux fois de suite |

Garde `reseau-ferme.spec.ts` : verte ; rouge sur les quatre projets quand le mandataire est retiré.

## Comment tester
- Test ciblé : `pnpm test:e2e google -g "sans JavaScript" --project=webkit-phone-views-off --project=webkit-desktop-views-off --project=webkit-phone --project=webkit-desktop --repeat-each=60 --workers=22`, puis `pnpm test:e2e reseau-ferme`.
- Sur l'appareil de test : sans objet.

## Points d'attention pour la revue
- La garde vise `example.com` : sur un poste sans Internet, elle serait verte même sans le réglage.
- Un LiveKit d'essai placé sur une autre machine (`E2E_LIVEKIT_URL`) ne serait plus joignable : seules les adresses de la machine sont permises.

## Fichiers modifiés
`e2e/playwright.config.ts`, `e2e/tests/support/closed-network.ts`, `e2e/tests/reseau-ferme.spec.ts`, `e2e/tests/helpers/google.ts`, `e2e/tests/helpers/all-on.ts`, `e2e/tests/compte-client-google.spec.ts`, `e2e/tests/connexion-google.spec.ts`.

## Revue + QA (JJ/MM/AAAA)
