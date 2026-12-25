# BUG-052 — La page hors connexion annonce « Pas de connexion internet » quand c'est Rendo qui ne répond pas

- **Statut** : à corriger
- **Gravité** : mineure (cas rare, message trompeur)
- **Trouvé le** : 25/12/2026, par le porteur sur son téléphone Android (appli installée, essai local)
- **Tickets liés** : 023 (page hors connexion)
- **Branche** : `fix/BUG-052-serveur-injoignable`

## Étapes pour reproduire
1. Installer Rendo sur le téléphone depuis un site local et ouvrir l'appli.
2. Arrêter le site, en laissant le Wi-Fi du téléphone connecté.
3. Ouvrir une page de l'appli, puis toucher « Réessayer ».

## Attendu
Quand le téléphone se dit connecté, la page dit que Rendo ne répond pas et invite à réessayer. Elle ne met pas en cause la connexion de l'utilisateur.

## Obtenu
« Pas de connexion internet », « Vérifiez votre Wi-Fi ou vos données mobiles », puis « Toujours pas de connexion ». Reproduit sur l'appareil.

## Portée
Le service worker n'affiche cette page que si la requête échoue sans réponse (serveur injoignable, coupure, DNS). Une erreur renvoyée par le serveur ou par l'hébergeur (500, 502, 503) passe telle quelle et n'est pas concernée (ticket 023, CA2).

## Piste
- Choisir le texte selon `navigator.onLine`, à l'ouverture de la page et à chaque « Réessayer » : faux → textes actuels ; vrai → nouveaux textes.
- `navigator.onLine` reste vrai sur un Wi-Fi sans internet (BUG-011). Dans ce cas, on ne sait pas d'où vient la panne : le nouveau texte ne doit donc pas affirmer que la connexion de l'utilisateur marche.
- Garder la page sans cache et le retour automatique quand la connexion revient. Vérifier ce que devient la phrase « Elle s'ouvrira toute seule… » : si le téléphone est déjà connecté, l'événement `online` ne viendra pas.
- Fichiers : `apps/web/src/installable/`, `packages/i18n/src/messages/{fr,ar}/offline.json`.

## Textes (à fixer par le PO, en français et en arabe)
Proposition de départ : « Rendo ne répond pas pour le moment. Réessayez dans un instant. »

## Critères d'acceptation
- [ ] CA1 : téléphone connecté et serveur injoignable → nouveaux textes, en français et en arabe, à l'ouverture et après « Réessayer ».
- [ ] CA2 : téléphone hors connexion → textes actuels, inchangés.
- [ ] CA3 : aucune promesse d'ouverture automatique si elle ne peut pas avoir lieu.
- [ ] CA4 : toujours aucun cache, et les erreurs du serveur passent telles quelles.
- [ ] CA5 : captures des deux cas validées par le porteur.

## Correction

## Tests
Test à écrire d'abord (rouge avant) : `navigator.onLine` vrai et navigation en échec → nouveaux textes. Non-régression : `offline-page.test.ts`, `service-worker.test.ts`, `site-installable.spec.ts`.

## Comment tester
- Test ciblé : `offline-page.test.ts`, puis `site-installable.spec.ts`.
- Sur l'appareil de test : étapes ci-dessus, puis la même chose en mode avion.

## Fichiers modifiés

## Revue + QA
