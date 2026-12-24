# BUG-050 — Le test « trop de codes demandés » échoue quand il passe un quart d'heure

- **Statut** : à corriger
- **Gravité** : cosmétique (test seulement, l'appli n'est pas en cause), mais il rend la CI rouge
- **Trouvé le** : 24/12/2026, en CI de la PR #143, par la QA du ticket 029-b
- **Tickets liés** : 008, 029-b
- **Branche** : `fix/BUG-050-test-trop-de-codes`

## Étapes pour reproduire
Lancer le test « trop de codes demandés pour la même adresse » (`e2e/tests/pro-connexion.spec.ts`) juste avant hh:00, hh:15, hh:30 ou hh:45.

## Attendu
Le sixième envoi est refusé : « Trop de codes demandés. Réessayez un peu plus tard. »

## Obtenu
Le sixième envoi est accepté, aucun encadré : `locator('main').getByRole('alert')` introuvable. En CI, le test a commencé vers 17:44:59 et fini à 17:45:06 UTC.

Reproduit en local en reculant le compteur de 15 minutes entre deux envois : même échec, même message. Rejoué hors de ce moment : 70 sur 70 verts.

## Piste
`rateLimitWindowStart` (`packages/domain/src/rate-limit/rate-limit.ts`) compte par quarts d'heure fixes, alignés sur l'heure. Un test à cheval sur deux quarts d'heure voit son compteur repartir de zéro. Règle voulue du produit : ne pas la changer.

Correction proposée : dans le test, attendre le quart d'heure suivant s'il reste moins de 20 secondes, ou remplir le compteur en base, comme `helpers/codes-cap.ts`. Vérifier aussi le test arabe « code vide, puis trop de codes demandés » du même fichier et les autres tests qui atteignent une limite de débit.

## Correction

## Tests
Le test existant est son propre reproducteur ; laissé actif, car il n'échoue que quelques secondes par quart d'heure.

## Comment tester
- Test ciblé : `pnpm test:e2e pro-connexion -g "trop de codes"`, avec le recul du compteur ci-dessus : rouge avant, vert après.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
