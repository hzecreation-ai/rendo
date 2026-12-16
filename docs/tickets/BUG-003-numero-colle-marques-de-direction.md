# BUG-003 — Un numéro collé avec des marques de direction invisibles est refusé (C2, et P2 du professionnel)

- **Statut** : en revue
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

## Revue + QA (JJ/MM/AAAA)
