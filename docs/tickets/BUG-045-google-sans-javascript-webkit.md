# BUG-045 — Test instable : « C6 avec Google, sans JavaScript » atteint parfois la vraie page de Google sous WebKit

- **Statut** : à corriger
- **Gravité** : mineure (test seulement, le site fonctionne)
- **Trouvé le** : 24/12/2026, par la revue + QA du BUG-043
- **Tickets liés** : 027-g, BUG-043
- **Branche** : `fix/BUG-045-google-sans-javascript-webkit`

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

## Tests

## Comment tester
- Test ciblé : la commande ci-dessus, deux fois de suite sans échec.
- Sur l'appareil de test : sans objet.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
