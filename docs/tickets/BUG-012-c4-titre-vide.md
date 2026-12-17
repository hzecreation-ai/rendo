# BUG-012 — Écran C4 « Votre rendez-vous » : titre de la page vide au contrôle d'accessibilité, après « Je confirme » ou « Oui, annuler » (tests instables en CI)

- **Statut** : corrigé — fusionné dans develop (2026-12-17, PR #56)
- **Gravité** : mineure (tests de bout en bout instables en CI ; rien de perceptible pour l'utilisateur : le titre manque quelques millisecondes)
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
Cause établie (voir « Cause »). Ce n'est **pas** un conflit entre le `generateMetadata` du 021-e et la mise en page : la page n'a qu'un titre, toujours le bon. C'est le test qui lance axe pendant un court trou du titre, propre à Next.js 16.

## Cause
Après « Je confirme » ou « Oui, annuler », le composant `ClientAppointmentActions` reçoit de l'action serveur l'adresse `?fait=…` et fait `router.replace(path)`. L'adresse change, donc Next.js monte un **nouveau** segment de page. Dans Next 16, le titre (métadonnées) est rendu dans un `<Suspense>` propre au segment (`next/dist/lib/metadata/metadata.js`, `MetadataWrapper`), puis remonté dans le `<head>` par React. Au montage du nouveau segment, React retire l'ancien `<title>`, affiche d'abord le contenu de la page (dont le message de réussite), puis remet le `<title>` **au rendu suivant**.

Preuves (essais locaux avec un observateur de mutations posé dans la page avant l'appui ; test temporaire, retiré ensuite) :
- Pendant « Je confirme », l'ordre est toujours le même : titre « Votre rendez-vous · Nadia Tazi » → titre vide **au même instant où le message « Merci, votre rendez-vous est confirmé. » paraît** → titre remis 2 ms (Chromium) à 60 ms (WebKit) plus tard. Reproduit à chaque essai, sur les deux moteurs.
- Avec `router.refresh()` sur la même adresse (essai), aucun trou : c'est bien le changement de segment qui le crée. `history.replaceState` puis `router.refresh()` : même trou. Métadonnées bloquantes (`htmlLimitedBots: /.*/`) : même trou.
- Même trou sur un autre écran, C1 (choix d'un jour, `router.push` vers une autre adresse) : 3 essais sur 8. C'est donc le comportement de Next.js à chaque navigation dans l'appli, pas un défaut de C4.
- Trace de la CI en échec (exécution 50024739600, artefact `rapport-e2e-partie-2`) : axe est lancé environ 80 ms après la dernière vérification ; l'annonceur de navigation de Next.js (`role="alert"`) a lu « Votre rendez-vous » (le `h1`), ce qu'il ne fait que si le titre de la page est vide à ce moment : le trou a bien eu lieu en CI, plus long sous charge.

Conséquence pour l'utilisateur : le titre de l'onglet manque quelques millisecondes, imperceptible. Un lecteur d'écran peut entendre l'annonce de navigation « Votre rendez-vous » (le titre principal de la page) au lieu du titre complet ; le message de réussite, qui reçoit le focus, est annoncé de toute façon.

Le test vérifiait le message de réussite puis lançait axe aussitôt : axe tombait parfois dans le trou (`document-title : html`).

## Correction
Test seulement (`e2e/tests/votre-rendez-vous.spec.ts`) : dans « Je confirme… » et « annulation en deux temps… », avant axe, `await expect(page).toHaveTitle(TEXT.fr.pageTitle(name))`. Le contrôle n'est pas affaibli, il est renforcé : le test exige maintenant le titre exact après l'envoi, et axe tourne toujours, sans exception de règle. Un titre réellement perdu ferait échouer le test.

Pas de changement du produit : supprimer le trou demanderait de ne plus changer d'adresse après l'envoi (message porté par l'état du composant au lieu de `?fait=…`), donc de revoir la conception du 021-e, pour un effet imperceptible et commun à toutes les navigations de l'appli.

## Tests
- Avant correction : le trou du titre est reproduit à chaque essai par l'observateur. Le test d'origine ne tombe pas en local, même répété (120/120 verts, `--repeat-each=15 --workers=12`, 4 projets ; aussi avec le processeur ralenti ×20 et avec un `generateMetadata` ralenti de 400 ms, essais temporaires) : le trou local dure quelques millisecondes, la CI chargée le rend assez long pour axe. Pas de test reproducteur rouge versionné : la course dépend de la charge.
- Après correction : les deux tests, 4 projets, `--repeat-each=20 --workers=12` : **160/160 verts** ; tout `votre-rendez-vous.spec.ts`, 4 projets, `--repeat-each=5 --workers=12` : **320/320 verts**.
- `pnpm check` vert : format, lint, types, build ; tests unitaires et d'intégration 71 + 128 + 438 + 113 + 192 + 2 + 412 = 1 356 verts.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web build`, puis depuis `e2e/` : `E2E_PORT=3151 pnpm exec playwright test votre-rendez-vous -g "Je confirme » : message|annulation en deux temps" --repeat-each=20 --workers=12`.
- Sur l'appareil de test : sans objet (aucun changement visible).

## Points d'attention pour la revue
- Tout test qui lance axe juste après une navigation côté client (lien, `router.push` ou `router.replace`) peut tomber dans le même trou. Aujourd'hui, seuls ces deux tests de C4 le font. Si un autre test le fait plus tard : attendre le titre exact avant axe.
- Comportement de Next.js 16 (titre retiré puis remis à chaque navigation) : à signaler à l'architecte, à revoir à une montée de version de Next.js.

## Fichiers modifiés
- `e2e/tests/votre-rendez-vous.spec.ts`
- `docs/tickets/BUG-012-c4-titre-vide.md`

## Revue + QA (17/12/2026)

**Verdict : vert.** Cause bien établie, correction juste et plus exigeante qu'avant ; le même trou existait dans un test de P6, garde identique ajoutée par la QA (commit séparé).

### Suite complète
- `pnpm check` : vert (format, lint, types, build). Tests unitaires et d'intégration : 71 + 133 + 465 + 125 + 209 + 412 + 33 = **1 448 verts**, 0 échec. Les premiers lancements sont tombés sur des coupures de la base partagée (port 5433 injoignable depuis le poste pendant quelques minutes, base saine dans le conteneur) ; rejoué une fois la base revenue, sans rien arrêter.
- E2E ciblés (`E2E_PORT=3171`) : les deux tests C4 et les trois tests « P6 : axe dans les trois thèmes », 4 projets, `--repeat-each=10 --workers=8` : **200/200 verts** ; puis `votre-rendez-vous.spec.ts` et `rendez-vous-pro.spec.ts` en entier, 4 projets, `--repeat-each=3` : **396 verts, 24 sautés** (sauts prévus par les tests), 0 échec.

### Points examinés
1. **Cause** : convaincante. Vérifié dans Next 16.5.1 : `next/dist/lib/metadata/metadata.js` rend bien les métadonnées dans un `<Suspense>` propre au segment (`MetadataWrapper`) ; `ClientAppointmentActions` fait bien `router.replace(path)` vers `?fait=…`. Les essais rapportés (titre vidé au moment où le message paraît, aucun trou avec `router.refresh()` sur la même adresse, même trou sur C1, annonceur de Next ayant lu le `h1` dans la trace de CI) se tiennent. Pas de test reproducteur rouge : acceptable, la course dépend de la charge de la CI.
2. **Ne pas corriger le produit** : raisonnable. Effet visible : aucun (quelques ms sans titre d'onglet). Lecteur d'écran : l'annonce de navigation peut dire « Votre rendez-vous » (le `h1`) au lieu du titre complet ; le message de réussite, qui prend le focus, est lu de toute façon. Comportement commun à toutes les navigations de l'appli, à revoir à une montée de Next.js, comme le note la fiche.
3. **La correction ne masque rien** : axe tourne toujours, sans règle exclue ni filtre ajouté ; le titre exact est exigé (pas seulement « non vide »). Avant, axe aurait laissé passer un titre faux mais non vide (voir contre-épreuve).
4. **Autres tests qui lancent axe juste après une navigation dans la page** (relevé de tous les appels de `blockingAxeViolations` et `expectNoBlockingViolations` dans `e2e/tests/`) :
   - `rendez-vous-pro.spec.ts`, « écran P6 : axe dans les trois thèmes » : « Oui, annuler » → action serveur `redirect(path, RedirectType.replace)` vers `?issue=done` (navigation dans la page, même changement de segment que C4) → `toHaveURL` puis axe **aussitôt**. Même risque, évident ; **corrigé par la QA** à l'identique : `toHaveTitle("موعد · {client} · Rendo")` avant axe.
   - `reserver-sans-compte.spec.ts` (test axe et mise en page, Chromium) : « Réserver » → `redirect` vers `/{slug}/merci` → plusieurs étapes (feuille de style, mesure de la mise en page, défilement) avant axe. Risque faible (le trou dure quelques ms, ces étapes bien plus) ; **non modifié**. S'il tombe un jour sur `document-title` : même correction (`toHaveTitle(TEXT[locale].donePageTitle(name))`).
   - Sans risque : `agenda-jour` (« Jour précédent » est un `<a>` simple, donc rechargement complet), `elements-de-base` en arabe (lien de langue `<a>` simple), `pro-connexion` étapes 1 → 2, `votre-profil` et `vos-creneaux` avec erreurs (pas de changement d'adresse), `votre-lien` (copie refusée, puis `page.goto`), tous les autres après `page.goto`.
   - La phrase « Aujourd'hui, seuls ces deux tests de C4 le font » (points d'attention) était donc inexacte : P6 aussi. Règle ajoutée dans `docs/tests.md` (1.2) pour les prochains tests.

### Revue de code
Bloquant : (aucun)
Important : (aucun)
Mineur :
- Le commentaire de la correction est répété mot pour mot dans les deux tests C4 ; acceptable, chacun reste lisible seul.

### Petites corrections faites par la QA (commit séparé)
- `e2e/tests/rendez-vous-pro.spec.ts` (« écran P6 : axe dans les trois thèmes ») : attente du titre exact avant axe après « Oui, annuler », même garde que C4.

### Contre-épreuves
- Mutation temporaire des deux `generateMetadata` (C4 : aucune métadonnée si `?fait` ; P6 : aucune si `?issue`), site reconstruit → les deux tests C4 et le test P6 « CLAY » échouent sur `toHaveTitle` (« Expected: "Votre rendez-vous · Nadia Tazi" / Received: "Rendo" » ; P6 de même en arabe). Sans la garde, axe n'aurait rien vu (titre « Rendo » non vide). Mutation annulée (`git checkout`), aucun changement du produit restant, site reconstruit.

### Non vérifié
- La CI elle-même (le trou n'apparaît que sous sa charge) : à confirmer sur les exécutions de la PR #56 puis de `develop`.
- `pnpm test:e2e` complet (consigne : seulement ces e2e).
- Lecteur d'écran réel (annonce de navigation de Next.js). Appareil du porteur : sans objet (aucun changement visible).
