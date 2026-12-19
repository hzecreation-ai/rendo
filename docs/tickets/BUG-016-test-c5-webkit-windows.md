# BUG-016 — Tests de bout en bout qui finissent sur C5 : rouges dans WebKit sur un poste Windows (pas de WebRTC)

- **Statut** : en revue
- **Gravité** : mineure (tests seulement, poste local ; le produit n'est pas en cause)
- **Trouvé le** : 17/12/2026, par la QA du ticket 044
- **Tickets liés** : 022-d (`rejoindre-la-visio.spec.ts`), 022-e (contrôle du navigateur sur C5), 044 (`essai-visio-recette.spec.ts`)
- **Branche** : `fix/bugs-tests-instables` (avec BUG-010 et BUG-011 ; nom prévu à l'origine : `fix/BUG-016-test-c5-webkit-windows`)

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
Le produit a raison : sans WebRTC, C5 doit montrer « Ouvrez ce lien dans Chrome ou Safari » (ticket 022-e). La cause du rouge est le test, qui attendait toujours « Votre visio » et dépendait de la vitesse de la page (titre du serveur encore visible, ou déjà remplacé). Les deux tests lisent maintenant ce que le navigateur sait faire (même contrôle que la page : `RTCPeerConnection` et `getUserMedia`, aide `canRunVideo` de `e2e/tests/helpers/media.ts`) et attendent le titre correspondant : « Votre visio » s'il a WebRTC, sinon la page « navigateur non permis ». Le résultat ne dépend plus de la vitesse de la page. L'adresse `/visio/{jeton}` reste vérifiée. Rien n'est sauté : dans Chromium et dans le WebKit de Linux (CI), le test exige toujours « Votre visio ».

## Tests
- Avant (ancienne assertion, 19/12/2026, poste Windows, `rejoindre-la-visio`, deux projets WebKit `views-off`, 5 passages chacun, sans nouvelle tentative) : **4 rouges sur 10**.
- Après : les deux tests (`rejoindre-la-visio` « … puis l'écran C5 », `essai-visio-recette` « … puis C5 dans la fenêtre »), 4 projets `views-off` (Chromium et WebKit, téléphone et ordinateur), `--repeat-each=10` : **80/80 verts**.

## Comment tester
- Test ciblé : la commande des étapes, trois fois (`--repeat-each=3`) sur un poste Windows → vert.

## Fichiers modifiés
- `e2e/tests/helpers/media.ts` (aide `canRunVideo`)
- `e2e/tests/rejoindre-la-visio.spec.ts`
- `e2e/tests/essai-visio-recette.spec.ts`

## Réalisation (19/12/2026, développeur)
- Fait : titre attendu sur C5 choisi selon les fonctions du navigateur ; aucun changement du produit.
- Comment tester : depuis `e2e/`, après `pnpm --filter @rdv/web build:e2e` : `E2E_PORT=3721 pnpm exec playwright test rejoindre-la-visio essai-visio-recette -g "puis l'écran C5|puis C5 dans la fenêtre" --project=webkit-phone-views-off --project=webkit-desktop-views-off --repeat-each=10`.
- Points d'attention pour la revue : sur un poste Windows, WebKit ne vérifie donc que la page « navigateur non permis » après « Rejoindre la visio » ; l'écran C5 lui-même dans WebKit n'est vérifié que par la CI (Linux).

## Revue + QA (JJ/MM/AAAA)
