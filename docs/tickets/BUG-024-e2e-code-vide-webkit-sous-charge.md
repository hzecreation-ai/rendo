# BUG-024 — Tests e2e WebKit : le code saisi juste après l'arrivée du second temps part vide (C6, C7), sous charge

- **Statut** : revue + QA verte, à fusionner
- **Gravité** : mineure (tests instables ; aucun effet constaté pour un utilisateur)
- **Trouvé le** : 23/12/2026, par la QA du ticket 056
- **Tickets liés** : 027-a (aide `signInAsClient`), 027-d (`compte-client-email.spec.ts`, C7 « Ajouter votre numéro »), 055, 056
- **Branche** : `fix/BUG-024-e2e-code-vide-webkit`

## Étapes pour reproduire
1. `pnpm --filter @rdv/web build:e2e`
2. `E2E_PORT=3290 pnpm --filter @rdv/e2e exec playwright test compte-client-connexion compte-client-email --project=webkit-phone-views-off --project=webkit-desktop-views-off --repeat-each=4 --workers=6`
3. Recommencer deux ou trois fois, de préférence quand d'autres builds tournent sur le poste.

## Attendu
Tous les tests verts.

## Obtenu
De temps en temps (0 à 4 échecs sur environ 250, **sur `develop` comme sur la branche du 056**), en WebKit seulement : `expect(page).toHaveURL(/\/mes-rendez-vous…/)` échoue après « Continuer ». L'écran reste au second temps, champ du code **vide et en erreur** (`aria-invalid`) : le serveur a reçu un code vide (`emptyCode`).

Observé :
- C7 « Ajouter votre numéro » (`compte-client-email.spec.ts`, tests de la ligne ~343 et ~406 : `fill` du code ~150 ms après le clic d'envoi, sans attendre le second temps) ;
- C6 par WhatsApp, aide `signInAsClient` (`helpers/client-login.ts:58`) : `fill` 2 ms après l'apparition du titre « Saisissez votre code », clic 8 ms après ;
- C6 par e-mail, `signInByEmail` (`compte-client-email.spec.ts:100`).

Trace (QA 056) : envoi du code, puis la vérification part ~160 ms après, et revient en 5 à 11 ms sans redirection. La première demande d'état de l'envoi (`checkDelivery`) ne part que 3 s plus tard : **elle n'y est pour rien** (l'hypothèse « actions serveur sérialisées » de la fiche 056 ne correspond pas à la trace). Rejoués seuls (`--workers=1`), les mêmes tests sont verts (30/30).

Lecture de code, non reproduit à la main : un humain ne peut pas saisir 6 chiffres dans les ~150 ms qui suivent l'affichage du second temps.

## Piste
Probable : la valeur tapée par le test tombe pendant la fin de la transition de l'action d'envoi (remise à zéro automatique du formulaire par React 19 après une action de formulaire, ou champ remonté par sa `key` `code-${responseCount}`), avant que l'écran soit stable. Correction proposée côté tests : avant `fill`, attendre que le second temps soit stable, par exemple que le titre du second temps ait le focus (`toBeFocused()`, posé par un effet, donc après la fin du rendu), dans `signInAsClient`, `signInByEmail` et les tests de C7 « Ajouter votre numéro ». Si la cause s'avère côté composant (valeur perdue après l'affichage), la corriger dans `WhatsAppCodeFormView` / `EmailCodeFormView`.

## Correction
**Cause réelle (23/12/2026)** : ni la remise à zéro du formulaire par React 19, ni le champ remonté par sa `key`. C'est un **vol de focus entre les deux temps de `fill` de Playwright**.
- `fill` se fait en deux temps : le script injecté donne le focus au champ et sélectionne son contenu, puis Playwright envoie le texte (`keyboard.insertText`) à **l'élément qui a le focus à ce moment-là**.
- À l'arrivée au second temps, l'écran pose le focus sur le titre (maquette C6, critère 4) par un effet (`useEffect`), donc après l'affichage. Sous charge, en WebKit, cet effet arrive quelques dizaines de millisecondes après le titre visible.
- Si l'effet tombe entre les deux temps de `fill`, le texte est frappé dans le titre (non modifiable) et perdu ; `fill` ne vérifie pas le résultat. « Continuer » envoie alors un code vide (`emptyCode`).

Preuves (diagnostic instrumenté, non versionné, et traces des échecs) :
- journal d'un échec : `form.reset` et l'ajout du champ du code dans le même rendu (la remise à zéro React a lieu avant toute saisie, elle n'y est pour rien) ; puis `focus INPUT#c6-code` (fill) à 626 ms, `focus H1#c6-code-title` (effet) à 632 ms, **aucun événement `input`**, puis `submit code=""` ;
- trace d'un échec C7 : l'instantané pris juste après `fill` montre déjà le champ vide ; la requête de vérification part avec `code` vide.

**Un vrai utilisateur ne perd rien** : rien n'efface ce qui est tapé. Le seul effet possible est le déplacement du focus vers le titre dans la ou les premières images après l'affichage, avant que quiconque puisse toucher le champ (encore moins y coller un code) ; ce qui serait déjà saisi resterait dans le champ. Pas de correction du produit.

**Correction côté tests** : nouvelle aide `waitForCodeStep(page, titre, niveau)` dans `e2e/tests/helpers/client-login.ts`, qui attend que le titre du second temps ait le focus (écran stable) ; appelée avant la saisie du code dans `signInAsClient`, `signInByEmail`, CA7 par e-mail, le parcours arabe de C6 et les trois tests de C7 « Ajouter votre numéro » qui n'attendaient pas le second temps. Au passage, les locators des boutons « Continuer » / « متابعة » et d'envoi (`requestWhatsAppCode`) sont exacts (`exact: true`), pour ne pas attraper « Continuer avec Google » (leçon du ticket 013).

## Tests
- Avant correction (même poste) : 5 échecs sur 256 à la première passe de la commande des étapes ; puis 3 échecs sur 396 en ajoutant le diagnostic.
- Après correction, commande des étapes (`compte-client-connexion compte-client-email`, WebKit téléphone et ordinateur, `--repeat-each=4 --workers=6`, `E2E_PORT=3290`) : **3 passes de suite, 256 réussis, 8 sautés, 0 échec** à chaque passe.
- Passe chromium des mêmes specs (`chromium-phone-views-off`, `chromium-desktop-views-off`, mêmes options) : 260 réussis, 4 sautés, 0 échec.
- `prettier --check`, `eslint` sur les fichiers touchés et `pnpm --filter @rdv/e2e typecheck` : verts.
- Aucun code du produit modifié : pas de test unitaire ni d'intégration à ajouter.

## Comment tester
- Test ciblé : la commande des étapes, trois fois de suite, sans échec.
- Sur l'appareil de test : sans objet.

## Fichiers modifiés
- `e2e/tests/helpers/client-login.ts` : aide `waitForCodeStep`, utilisée par `signInAsClient` ; boutons exacts.
- `e2e/tests/compte-client-connexion.spec.ts` : parcours arabe, boutons exacts.
- `e2e/tests/compte-client-email.spec.ts` : `signInByEmail`, CA7, tests de C7 « Ajouter votre numéro », bouton « Continuer » exact.

## Points d'attention pour la revue
- Même schéma (saisie du code sans attendre le focus du titre), hors du périmètre de cette fiche et non touché : `signIn` de `e2e/tests/helpers/pro-login.ts` (P1, utilisé par beaucoup de specs ; le ticket 013 y ajoute « Continuer avec Google », d'où un risque de conflit), `mes-rendez-vous.spec.ts` (~ligne 110), et les autres specs qui saisissent un code (`ajouter-adresse`, `pro-connexion`, `reglages-whatsapp`, `votre-lien`). À traiter de la même façon si des échecs du même genre y apparaissent.
- Durcissement possible du produit, non fait (aucun effet pour un utilisateur) : ne pas déplacer le focus vers le titre si le focus est déjà dans le formulaire.

## Revue + QA (23/12/2026)

**Verdict : vert**. La cause est démontrée (contre-épreuve déterministe), la correction couvre tous les endroits de la fiche, sans attente fixe ; rien à corriger dans cette fiche. Les mêmes saisies dans d'autres specs partent dans une fiche à part (BUG-025).

### Suite complète
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck` : verts. `pnpm --filter @rdv/web build:e2e` : vert. Suite e2e complète non lancée (consigne : seulement les specs touchées) ; aucun code du produit modifié, donc pas de tests unitaires ni d'intégration à rejouer.
- Commande des étapes, WebKit téléphone et ordinateur, `--repeat-each=4 --workers=6`, `E2E_PORT=3291` : **passe 1 : 256 réussis, 8 sautés, 0 échec ; passe 2 : 256 réussis, 8 sautés, 0 échec**.
- Mêmes specs, Chromium téléphone et ordinateur, mêmes options : **260 réussis, 4 sautés, 0 échec**.
- Autres appelants de `requestWhatsAppCode` / `signInAsClient` (pour les locators devenus exacts) : `numero-sans-whatsapp`, `mes-rendez-vous`, `ajouter-adresse`, `supprimer-compte-client`, `suivi-envoi-et-code-email`, Chromium et WebKit téléphone : **94 réussis, 0 échec**.

### Vérification de la cause
- `whatsapp-code-form.tsx` et `email-code-form.tsx` : à l'arrivée au second temps, un `useEffect` (dépendances `responseCount`, `state`, `isArrivingOnCode`) pose le focus sur le titre ; aux réponses suivantes, sur le champ du code. Il ne s'exécute qu'une fois par réponse du serveur (le suivi de l'envoi `checkDelivery` ne change pas `state`). Rien n'efface la valeur du champ après l'affichage.
- Contre-épreuve 1 (titre focalisé 400 ms après l'affichage, `setTimeout`) : CA4 de C6 reste vert même **sans** `waitForCodeStep`. Le texte déjà frappé reste dans le champ quand le focus part : seule compte la fenêtre entre les deux temps de `fill`, ce qui confirme le mécanisme décrit par le développeur (et pas une remise à zéro tardive).
- Contre-épreuve 2 (vol du focus par le titre juste après le premier focus du champ, `queueMicrotask`, sinon à 2,5 s) : **sans** `waitForCodeStep` dans `signInAsClient`, CA4 (`--repeat-each=3`, Chromium et WebKit téléphone) : **3 échecs sur 6**, exactement le symptôme de la fiche (`toHaveURL(/\/mes-rendez-vous$/)` reçoit `/connexion`) ; **avec** l'aide : 6 sur 6 verts. Mutations annulées, `git diff` vide, site reconstruit avant les passes ci-dessus.

### Un vrai utilisateur peut-il perdre quelque chose ?
Non, en pratique. Le focus ne bouge qu'une fois, dans les quelques images qui suivent l'affichage du second temps ; ce qui est déjà tapé reste dans le champ. Pour perdre une frappe, il faudrait toucher le champ **et** taper dans les quelques millisecondes où l'effet n'a pas encore tourné : impossible pour un humain (le temps de voir le champ dépasse largement le délai de l'effet), y compris avec un téléphone lent. Le collage et la suggestion du code par le clavier (`autocomplete="one-time-code"`) demandent d'abord un appui dans le champ, donc après l'effet. Lecteur d'écran : le déplacement vers le titre est voulu (maquette C6, critère 4) ; l'utilisateur passe ensuite au champ par Tab (test « au clavier seul » vert). Recommandation : pas de correction du produit ; le durcissement « ne pas déplacer le focus si un champ du formulaire l'a déjà » reste possible mais non nécessaire (mineur, voir plus bas).

### Critères (attendu de la fiche)
- Tous les tests verts sous charge, WebKit : ✅ deux passes de 256 sans échec (et trois passes du développeur).
- Tous les endroits cités couverts : ✅ `signInAsClient`, `signInByEmail`, CA7 par e-mail (« mauvais code »), parcours arabe de C6, trois tests de C7 « Ajouter votre numéro » sans attente ; les deux autres saisies de ces specs attendaient déjà `toBeFocused()` (l. ~100/170 et ~344) ou passent par le clavier après le focus du titre (l. ~188).
- Pas d'attente fixe : ✅ aucun `waitForTimeout` dans les fichiers touchés ; l'attente est une assertion `toBeFocused()` qui se réessaie.

### Conditions de vérification
- Thème, police agrandie, petit écran, hors ligne : sans objet (aucun changement visible) ; les tests à 320 px et 200 % des specs touchées restent verts.

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun dans cette fiche) — mêmes saisies sans attente ailleurs : fiche **BUG-025** créée (`mes-rendez-vous` ~l. 110, `connexion-whatsapp-pro` `signInByWhatsApp`, `suivi-envoi-et-code-email` `openC7AddPhoneCode`, `ajouter-adresse` ~l. 278 en arabe). Correction : la contre-hypothèse de la fiche est à corriger : `signIn` de `helpers/pro-login.ts`, `pro-connexion` et `votre-lien` **ne sont pas concernés** (P1 par e-mail, `LoginForm`, pose le focus sur le champ du code, pas sur un titre).

Mineur :
- `waitForCodeStep` vit dans `helpers/client-login.ts` alors qu'il servira aussi aux écrans du professionnel (BUG-025) ; le déplacer dans un fichier d'aides commun à ce moment-là, sans urgence.
- Durcissement possible du produit (non demandé) : dans l'effet des deux formulaires, ne pas poser le focus sur le titre si `document.activeElement` est déjà un champ du formulaire. Sans effet mesurable pour un utilisateur ; à ne faire que si l'équipe veut se passer de l'attente dans les tests.
- `exact: true` sur les boutons : vérifié contre les libellés de `packages/i18n` (fr et ar) et tous les appelants de `requestWhatsAppCode` (y compris les specs de captures, libellés identiques) ; aucun appelant cassé.

### Petites corrections faites par la QA (commit séparé)
- (aucune)

### Tests ajoutés par la QA
- Aucun test : la correction est elle-même dans les tests. Règle ajoutée dans `docs/tests.md`, partie 1.2 (saisie juste après un changement d'écran qui déplace le focus).

### Non vérifié
- Suite e2e complète (`pnpm test:e2e`) et `pnpm check` complet : non lancés (consigne de la passe) ; la CI les jouera sur la PR.
- Essai sur l'appareil : sans objet (aucun changement du produit).
