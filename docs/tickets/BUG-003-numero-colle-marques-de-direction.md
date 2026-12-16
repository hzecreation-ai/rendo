# BUG-003 — Un numéro collé avec des marques de direction invisibles est refusé (C2, et P2 du professionnel)

- **Statut** : corrigé — fusionné dans develop (2026-12-16, PR #28)
- **Gravité** : mineure (gêne réelle pour un client sur téléphone en arabe qui colle son numéro ; contournement : le taper)
- **Trouvé le** : 16/12/2026, par QA du ticket 015 (revue + QA)
- **Tickets liés** : 015 (numéro du client, C2), 009 (numéro du professionnel, P2 : même nettoyage `cleanPhoneInput`)
- **Branche** : `fix/BUG-003-numero-colle`

## Étapes pour reproduire
1. Sur C2, coller dans « Votre numéro WhatsApp » un numéro copié depuis la fiche d'un contact WhatsApp ou depuis les contacts d'un téléphone réglé en arabe (le texte copié contient souvent des marques de direction invisibles, par exemple `U+202A … U+202C` ou `U+200E`).
2. Appuyer sur « Réserver ».

## Attendu
Le numéro est accepté (`+212612345678`) : ces marques ne se voient pas et ne changent rien au numéro.

## Obtenu
`booking.error.invalidPhone` (« Vérifiez ce numéro… ») alors que le numéro affiché est juste. Lecture de code et essai par test unitaire (`parseClientPhone("‪+212 6 12 34 56 78‬")` → `{ ok: false }`) ; non reproduit sur l'appareil.

## Piste
`cleanPhoneInput` (`packages/domain/src/professional/phone-input.ts`) retire espaces, points, tirets et parenthèses, mais pas les marques de direction Unicode (`U+200E`, `U+200F`, `U+202A` à `U+202E`, `U+2066` à `U+2069`). Les ajouter aux caractères retirés (une ligne). Le numéro du professionnel (P2, ticket 009) en profite aussi.

## Correction
Réalisée le 16/12/2026. Cause : `cleanPhoneInput` ne retirait que les séparateurs visibles ; les caractères invisibles collés avec le numéro restaient, et le contrôle « chiffres seulement » refusait le numéro.

`cleanPhoneInput` retire désormais, avant les séparateurs, les caractères invisibles (expression `INVISIBLE_MARKS`) :
- marques de direction : `U+200E` (LRM), `U+200F` (RLM), `U+061C` (ALM, marque arabe, ajoutée car fréquente sur un téléphone en arabe) ;
- plongements et forçages `U+202A` à `U+202E` (LRE, RLE, PDF, LRO, RLO) ; isolats `U+2066` à `U+2069` (LRI, RLI, FSI, PDI) ;
- espaces et liants sans chasse : `U+200B` à `U+200D`, `U+2060`, `U+FEFF` (ajoutés : même effet, collés de la même façon).

Les espaces insécables (`U+00A0`, `U+202F`, `U+2007`) étaient déjà retirés (`\s`) ; des tests le confirment désormais. La longueur maximale de la saisie (24 caractères sur C2, 20 sur P2, 30 côté serveur) est inchangée : un numéro complet entouré de deux marques y tient.

Une seule fonction corrigée, utilisée par C2 (`parseClientPhone`) et P2 (`parseProMobile`, et la remise en groupes à la sortie du champ).

## Tests
- Reproducteur réactivé : `packages/domain/src/booking/client-details.test.ts`, « BUG-003 : marques de direction invisibles autour d'un numéro collé : ignorées », complété (toutes les marques ci-dessus, espaces insécables, chiffres arabes orientaux entourés de marques) ; nouveau cas : numéro étranger avec marques accepté, marques seules ou numéro incomplet refusés.
- `packages/domain/src/professional/pro-mobile.test.ts` : deux cas BUG-003 (`cleanPhoneInput` sur chaque marque ; `parseProMobile` et `groupMoroccanMobileInput` avec un numéro collé).
- Bout en bout (Chromium) :
  - `e2e/tests/reserver-sans-compte.spec.ts` : « fr / ar : numéro collé avec des marques de direction invisibles : accepté (BUG-003) » (fr : `U+202A…U+202C` et espaces insécables ; ar : isolat `U+2066…U+2069`, chiffres arabes orientaux, RLM) → C3, numéro redit en groupes, enregistré au format international ;
  - `e2e/tests/votre-profil.spec.ts` : « P2 : numéro collé avec des marques de direction invisibles (BUG-003) », fr et ar → remis en groupes à la sortie du champ, enregistré.
- Résultats du 16/12/2026 : `pnpm check` vert (domain 311, web 235, db 129, i18n 49, integrations 8, plus 55 tests ; build réussi) ; e2e `reserver-sans-compte.spec.ts` et `votre-profil.spec.ts` : 163 réussis, 45 sautés (sautés voulus : cas « une fois suffit » hors Chromium), 0 échec ; les 8 cas BUG-003 réussis (Chromium téléphone et ordinateur). Suite e2e complète non relancée (laissée à la CI).
- Le collage est simulé par `fill` (même texte, caractères invisibles compris), pas par le presse-papiers du système.

## Comment tester
- Tests ciblés : `pnpm --filter @rdv/domain test client-details.test.ts` et `pnpm --filter @rdv/domain test pro-mobile.test.ts` (le seuil de couverture échoue sur un lancement partiel, c'est normal ; regarder « Tests … passed »).
- Bout en bout : depuis `e2e/`, `pnpm exec playwright test reserver-sans-compte.spec.ts votre-profil.spec.ts -g BUG-003`.
- Sur l'appareil de test : copier son numéro depuis WhatsApp (téléphone en arabe), le coller sur C2, réserver ; idem sur P2 avec un nouveau compte professionnel. **Non vérifié sur l'appareil.**

## Points d'attention pour la revue
- Liste des caractères retirés un peu plus large que la piste (ALM, sans-chasse) : aucun effet sur un numéro valide, et ils ne peuvent pas faire accepter un numéro faux (le contrôle de forme vient après).
- Un champ qui ne contient que des marques invisibles n'est pas « vide » pour `parseProMobile` (`trim` ne les retire pas) : il est refusé en `INVALID` plutôt que `EMPTY`. Cas très improbable ; laissé tel quel.

## Fichiers modifiés
- `packages/domain/src/professional/phone-input.ts`
- `packages/domain/src/booking/client-details.test.ts`
- `packages/domain/src/professional/pro-mobile.test.ts`
- `e2e/tests/reserver-sans-compte.spec.ts`
- `e2e/tests/votre-profil.spec.ts`
- `docs/tickets/BUG-003-numero-colle-marques-de-direction.md`

## Revue + QA (16/12/2026)

**Verdict : vert.** La correction tient en une ligne, juste et sans risque : seuls des caractères invisibles disparaissent, jamais un chiffre ni le « + », et le contrôle de forme qui suit refuse toujours un numéro faux. Passe faite sur `qa/BUG-003` (worktree séparé), à partir de `c1965fb`.

### Suite complète
- `pnpm install --frozen-lockfile`, puis `pnpm check` : vert (format, lint, types ; domain 314, web 235, db 129, i18n 49, integrations 8, plus 55 ; build réussi), après les ajouts de la QA.
- `E2E_PORT=3195 pnpm test:e2e` (suite complète, quatre navigateurs) : 1112 réussis, 534 sautés (voulus), 2 échecs **sans lien avec le bug** : `presentation.spec.ts:376` (affichage principal en arabe 3,2 s au lieu de 2,5 s en réseau lent simulé) et `votre-lien.spec.ts:509` (P4 à 320 px et 200 %, délai de 30 s dépassé), tous deux sur Chromium téléphone, pendant que d'autres agents compilaient. Rejoués seuls 3 fois chacun : 9 sur 9 réussis. Aucun de ces écrans n'est touché par le diff.
- Les 8 cas e2e BUG-003 réussis (Chromium téléphone et ordinateur ; sautés sur WebKit, voulu : la règle est sur le serveur et couverte en unitaire).

### Points demandés
- **Ne fait pas accepter un numéro faux** : ✅ `cleanPhoneInput` ne fait que retirer ; `parseClientPhone` et `parseProMobile` gardent ensuite le contrôle « + éventuel puis chiffres », la longueur, le préfixe 06/07 et `libphonenumber-js` pour l'étranger. Garde-fous ajoutés (fixe 05, trop court, trop long, lettre O, « + » au milieu, étranger incomplet, longueur maximale dépassée par des marques : tous refusés).
- **Liste de caractères juste** : ✅ `[\u061C\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]` : ALM, ZWSP, ZWNJ, ZWJ, LRM, RLM, LRE, RLE, PDF, LRO, RLO, WJ, LRI, RLI, FSI, PDI, BOM. Vérifié de façon exhaustive : sur tout le plan de base (U+0000 à U+FFFF), les seuls caractères effacés hors séparateurs sont exactement ceux-là (U+FEFF était déjà dans `\s`). Aucun chiffre, ni « + », ni lettre.
- **Chiffres arabes orientaux** : ✅ conversion faite avant le retrait ; `٠٦١٢…` entouré de RLM accepté (unitaire C2 et P2, e2e arabe C2 et P2).
- **C2 et P2** : ✅ une seule fonction, utilisée par `parseClientPhone` (C2, serveur) et `parseProMobile` (P2, serveur, et remise en groupes à la sortie du champ dans le navigateur) ; e2e fr et ar sur les deux écrans, numéro enregistré au format international.
- **Aucune régression** : ✅ suite complète ci-dessus ; anciens cas des tickets 009 et 015 inchangés et verts.

### Conditions de vérification
- Arabe (droite à gauche) : ✅ e2e ar sur C2 et P2. Petit écran : ✅ (Chromium téléphone). Thèmes, police agrandie, hors ligne : sans objet (aucun changement d'affichage).

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- `phone-input.ts:13` — les forçages LRO et RLO (U+202D, U+202E) changent l'**ordre d'affichage** des chiffres : un numéro collé avec RLO s'affiche à l'envers dans le champ, mais il est lu dans l'ordre réel des caractères. Cas très improbable (ni WhatsApp ni les contacts Android n'utilisent de forçage) et rattrapé par l'affichage du numéro enregistré (P2 le remet en groupes à la sortie du champ, C3 le redit). Laissé tel quel ; à revoir seulement si un cas réel apparaît.
- `parseProMobile` : un champ ne contenant que des marques invisibles est refusé en `INVALID` et non `EMPTY` (déjà signalé par le développeur) ; sans conséquence.
- Longueur maximale du champ dans le navigateur (24 sur C2, 20 sur P2) : un numéro de 19 caractères (« +212 06 12 34 56 78 ») entouré de deux marques dépasse 20 sur P2 ; le navigateur coupe alors la fin du collage, c'est-à-dire la marque de fin, sans effet sur le numéro. Pas de correction nécessaire.

### Petites corrections faites par la QA (commit séparé)
- `client-details.test.ts` : un cas annoncé « écrit en échappements » était une copie en caractères invisibles bruts du premier cas ; réécrit en `\u202A…\u202C` (même valeur, lisible).

### Tests ajoutés par la QA
- `pro-mobile.test.ts`, « BUG-003 (garde-fou QA) : seuls les invisibles et les séparateurs disparaissent ; chiffres, « + » et lettres restent » : parcourt les 63 488 caractères du plan de base et compare la liste des caractères effacés à la liste annoncée.
- `pro-mobile.test.ts`, « BUG-003 (garde-fou QA) : des marques invisibles ne font jamais accepter un numéro faux » (P2), et `client-details.test.ts`, même intitulé (C2).
- `docs/tests.md` : ligne T15-14.

### Contre-épreuves
- Retrait de `.replace(INVISIBLE_MARKS, "")` dans `phone-input.ts:24` → 4 tests BUG-003 du développeur échouent (2 dans `client-details.test.ts`, 2 dans `pro-mobile.test.ts`) ; annulé, `git diff` vide.
- Ajout de `\u002B` (« + ») à `INVISIBLE_MARKS` → 9 tests échouent, dont le garde-fou exhaustif et les deux garde-fous « numéro faux » ; annulé, `git diff` vide.

### Non vérifié
- **Non vérifié sur l'appareil** : vrai copier-coller depuis WhatsApp et depuis les contacts d'un téléphone Android réglé en arabe (le collage est simulé par `fill`, mêmes caractères).
- iPhone (Safari) : non essayé ; la règle étant sur le serveur, le résultat ne dépend pas du navigateur.
- Contre-épreuve des tests e2e BUG-003 non faite (elle demande une reconstruction du site) ; la contre-épreuve unitaire porte sur la même fonction.
