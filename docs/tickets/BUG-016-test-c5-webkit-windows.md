# BUG-016 — Tests de bout en bout qui finissent sur C5 : rouges dans WebKit sur un poste Windows (pas de WebRTC)

- **Statut** : à corriger
- **Gravité** : mineure (tests seulement, poste local ; le produit n'est pas en cause)
- **Trouvé le** : 17/12/2026, par la QA du ticket 044
- **Tickets liés** : 022-d (`rejoindre-la-visio.spec.ts`), 022-e (contrôle du navigateur sur C5), 044 (`essai-visio-recette.spec.ts`)
- **Branche** : `fix/BUG-016-test-c5-webkit-windows`

## Étapes pour reproduire
1. Sur un poste Windows, site construit (`pnpm --filter @rdv/web build:e2e`), depuis `e2e/` :
   `pnpm exec playwright test rejoindre-la-visio essai-visio-recette --project=webkit-phone-views-off --project=webkit-desktop-views-off`
2. Regarder les tests « fenêtre ouverte, avant le début : … puis l'écran C5 » (022-d) et « visio : C3 montre le lien … puis C5 dans la fenêtre » (044).

## Attendu
Les tests passent dans tous les navigateurs du projet, ou sont sautés là où la visio ne peut pas tourner.

## Obtenu
Rouges dans WebKit (téléphone et ordinateur), presque à chaque passage : après « Rejoindre la visio », l'adresse `/visio/{jeton}` est bonne, mais le titre « Votre visio » est remplacé par « Ouvrez ce lien dans Chrome ou Safari » (page « navigateur non permis » du ticket 022-e). Le WebKit de Playwright pour Windows n'a ni `RTCPeerConnection` ni `getUserMedia` (vérifié : `typeof window.RTCPeerConnection === "undefined"`), donc `isVideoSupported` est faux après l'hydratation. Selon la vitesse de la page, le test voit parfois encore le titre rendu par le serveur : résultat instable. Reproduit sur `qa/044`, où le test 022-d (code non touché par 044) échoue de la même façon. La CI (Linux) n'est pas concernée d'après les fusions précédentes.

## Piste
Dans ces tests, vérifier seulement l'adresse `/visio/{jeton}` et l'un des deux titres (« Votre visio » ou « Ouvrez ce lien dans Chrome ou Safari »), ou sauter l'étape C5 quand le navigateur n'a pas WebRTC (`page.evaluate(() => typeof RTCPeerConnection === "function")`). Le contrôle du navigateur lui-même reste couvert par `visio-erreurs.spec.ts` (Chromium).

## Correction

## Tests

## Comment tester
- Test ciblé : la commande des étapes, trois fois (`--repeat-each=3`) sur un poste Windows → vert.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
