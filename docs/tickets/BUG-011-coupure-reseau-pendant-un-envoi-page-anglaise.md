# BUG-011 — Une coupure du réseau pendant un envoi de formulaire affiche une page d'erreur en anglais (confirmation d'annulation de P6, sans doute aussi les autres formulaires)

- **Statut** : à corriger
- **Gravité** : moyenne (relevée par le PO le 17/12/2026 ; à l'origine « mineure » : gêne sur réseau mobile faible ; rien n'est écrit, rien n'est perdu, le professionnel peut recharger)
- **Trouvé le** : 17/12/2026, par la QA du ticket 018
- **Tickets liés** : 018 (confirmation d'annulation, état 3d de la maquette P6), 008 (P1), 009 (P2), 010 (P3), 015 (C2)
- **Branche** : `fix/BUG-011-coupure-reseau-envoi`

## Décision PO (17/12/2026, recette du ticket 018)
Ne bloque pas le 018 ; traité à part. Gravité relevée à **moyenne** : le professionnel est souvent sur réseau mobile hors du bureau, et une page en anglais sans issue casse la confiance. À corriger **avant l'ouverture du pilote** (au plus tard avec le 021-z). Attendu en plus du message `cancelFailed` : une page d'erreur traduite (`fr`, `ar`), au vouvoiement, pour toute erreur imprévue (textes à fixer par le PO avec la correction).

## Étapes pour reproduire
1. Ouvrir un rendez-vous à venir sur P6 (`/pro/rendez-vous/{id}`), appuyer sur « Annuler le rendez-vous ».
2. Couper la connexion **sans que le navigateur le sache** (`navigator.onLine` reste vrai : réseau mobile qui décroche, Wi-Fi sans Internet ; dans Playwright, `page.route` qui abandonne les requêtes POST).
3. Appuyer sur « Oui, annuler le rendez-vous ».

## Attendu
La confirmation reste ouverte avec `proAppointment.error.cancelFailed` (« Le rendez-vous n'a pas pu être annulé. Vérifiez votre connexion, puis réessayez. »), comme quand le navigateur se sait hors ligne (état 3d de la maquette P6). Même attente pour les autres formulaires à action serveur (P1, P2, P3, C2), **non vérifiés** ici : même mécanisme (`useActionState`), même absence de `error.tsx`, à confirmer.

## Obtenu
Page d'erreur générique de Next.js, en anglais : « This page couldn't load. Reload to try again, or go back. » La confirmation disparaît ; le rendez-vous reste `BOOKED` (rien n'est écrit). Reproduit dans Chromium (projet `chromium-phone`), le 17/12/2026.

Le cas « hors ligne connu » (`navigator.onLine` faux) est, lui, bien traité par `cancel-controls.tsx` (test « hors ligne » de `rendez-vous-pro.spec.ts`).

## Piste
L'appel de l'action serveur rejette (erreur de `fetch`) ; `useActionState` relance l'erreur vers la limite d'erreur la plus proche, et le site n'a aucun `error.tsx` : Next.js montre sa page par défaut. Deux corrections possibles (à trancher par l'architecte, car elles valent pour tous les formulaires) :
- envelopper l'action côté navigateur (`try`/`catch` autour de l'appel, renvoyer l'état d'erreur réseau) dans chaque formulaire, ou par une petite aide commune ;
- et/ou ajouter un `error.tsx` traduit (français, arabe) dans l'espace du professionnel et sur les pages du client, pour qu'aucune erreur imprévue n'affiche de l'anglais.

## Correction

## Tests
Reproducteur désactivé : `e2e/tests/rendez-vous-pro.spec.ts`, `test.fixme("BUG-011 : coupure pendant l'envoi (en ligne) : …")`. Vérifié rouge le 17/12/2026 en remplaçant `test.fixme` par `test` (« element(s) not found » sur l'alerte `cancelFailed`). À réactiver avec la correction, et à recopier pour les autres formulaires.

## Comment tester
- Test ciblé : `E2E_PORT=… pnpm exec playwright test rendez-vous-pro -g "BUG-011"` depuis `e2e/`, une fois `test.fixme` remplacé par `test`.
- Sur l'appareil de test : sur le téléphone, ouvrir la confirmation, passer en mode avion **après** l'ouverture de la page mais en gardant le Wi-Fi connecté à un réseau sans Internet, puis « Oui ».

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
