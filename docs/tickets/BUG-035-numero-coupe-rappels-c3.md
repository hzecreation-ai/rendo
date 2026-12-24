# BUG-035 — Sur C3, le numéro de la phrase des rappels se coupe sur deux lignes

- **Statut** : corrigé, PR #139
- **Gravité** : mineure (le numéro est juste et complet, mais difficile à relire, surtout en arabe)
- **Taille** : S
- **Étape** : 4 — Le client réserve
- **Trouvé le** : 24/12/2026, par l'avis du designer et la recette PO du ticket 027-x
- **Tickets liés** : 015 (écran C3), 027-x (constat ; défaut antérieur à ce ticket), 027-a (même besoin déjà réglé sur l'écran du code), BUG-033 (numéro dans les **champs** à 200 % : autre défaut, autres fichiers)
- **Branche** : `fix/BUG-034-ponctuation-arabe-et-numero-c3` (avec le BUG-034, un commit par bug)

À faire après la fusion du 027-x, qui modifie le même fichier. Ne bloque ni cette fusion ni l'allumage de `CLIENT_ACCOUNT_VISIBLE`.

## Étapes pour reproduire
1. Réserver un rendez-vous avec un numéro marocain et arriver sur C3 (`/{slug}/merci`).
2. Lire « Vous recevrez un rappel sur WhatsApp… au +212 6 12 34 56 78 » :
   - en français et en arabe, à 320 px de large ;
   - en arabe, sur ordinateur (1280 px).

## Attendu
Le numéro reste d'un seul tenant : s'il ne tient pas en fin de ligne, il passe entier à la ligne suivante. C'est là que le client vérifie qu'il ne s'est pas trompé de numéro ; aucun autre message ne part à la réservation.

## Obtenu
- Français, 320 px : « … au +212 6 », puis « 12 90 84 55 » à la ligne.
- Arabe, 320 px et 1280 px : « +212 6 » en bout de ligne à gauche, la suite au début de la ligne suivante, à droite. L'œil doit traverser la phrase pour recoller le numéro.

Vu sur les captures du 027-x ; non reproduit sur l'appareil.

## Piste
`apps/web/src/app/(app)/[slug]/merci/page.tsx` : le numéro est dans un `<bdi dir="ltr">` simple, et `formatClientPhone` sépare les groupes par des espaces ordinaires, où la ligne peut se couper.

Reprendre la règle de l'écran du code (`apps/web/src/auth-code/whatsapp-code-form.tsx`) : numéro dans un bloc `inline-block max-w-full`. Il ne se coupe plus, sauf s'il est plus large que la ligne entière. Le point qui suit reste avec le numéro. Ne pas employer `whitespace-nowrap` seul : à 200 %, le numéro déborderait. Ne pas changer `formatClientPhone`, employé ailleurs.

Aucun texte à changer.

## Critères d'acceptation
- [x] CA1 : à police normale, `fr` et `ar`, à 320 px, 360 px et 1280 px, le numéro tient sur une seule ligne, pour `remindersInfo` et `remindersInfoHourOnly`.
- [x] CA2 : même résultat avec un numéro étranger (« +33 6 45 12 98 70 »).
- [x] CA3 : le point final n'est jamais seul au début d'une ligne.
- [x] CA4 : à 200 %, à 320 px, aucun débordement ni défilement horizontal. Le numéro peut se couper seulement s'il est plus large que la ligne.
- [x] CA5 : le numéro se lit de gauche à droite en arabe ; textes et contenu lu par un lecteur d'écran inchangés.
- [ ] CA6 : `pnpm check` et `pnpm test:e2e` verts ; captures avant/après (`fr` à 320 px, `ar` à 320 px et sur ordinateur) validées par le porteur. Captures validées par le porteur le 24/12/2026 (« Oui, je valide »). Suite complète : CI de la PR #139.

Test à écrire d'abord et à voir échouer : CA1 en arabe à 1280 px et en français à 320 px, avec un numéro fixe, en comptant les lignes occupées par le numéro (`getClientRects` sur son texte), après `document.fonts.ready`.

## Correction
Cause : le numéro était un texte ordinaire dans un `<bdi>`, coupé à ses espaces.

Dans `merci/page.tsx`, le numéro et la ponctuation collée derrière lui sont dans un bloc `inline-block max-w-full`, comme sur l'écran du code. Le numéro passe entier à la ligne suivante ; il ne se coupe que s'il est plus large que la ligne. La ponctuation est tirée de la phrase traduite : aucun texte changé, `formatClientPhone` non plus.

Point d'attention : à 320 px et 200 %, le numéro est plus large que la ligne et se coupe encore (CA4). En français, il commence alors sur sa propre ligne et laisse « au » seul au-dessus.

**Autres écrans** : C3 et l'écran du code sont les seuls à montrer un numéro au milieu d'une phrase. Ailleurs (P2, P6, P8, P9, P11, C7), il est seul sur sa ligne ou en tête de ligne.

## Tests
Plan : `docs/tests.md`, partie 7.80. Écrits d'abord et vus échouer : 8 sur 8 (fr et ar, 4 projets), y compris à 1280 px dans les deux langues.

- Après correction : 8 sur 8. `reserver-sans-compte` et `proposition-compte-client` en entier : aucun échec (chiffres dans la fiche du BUG-034, même passage).
- Lint et types : verts. `@rdv/web` : 1456 sur 1456.

CA1 à CA5 : faits. CA6 : suite complète en CI ; captures à valider par le porteur. À 1280 px, la coupure dépend du thème et de la phrase : les captures d'ordinateur montrent « Encre » et « Nuit et safran » en arabe, « Argile » et « Encre » en français. **Non vérifié sur appareil.**

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web build:e2e`, puis, depuis `e2e/`, `pnpm exec playwright test reserver-sans-compte -g "BUG-035"`.
- Sur l'appareil de test : réserver depuis le téléphone, en français puis en arabe, et relire la phrase des rappels.

## Fichiers modifiés
- `apps/web/src/app/(app)/[slug]/merci/page.tsx`
- `e2e/tests/reserver-sans-compte.spec.ts`, `e2e/tests/support/text-direction.ts`
- `e2e/tests/captures-bug035.spec.ts` (nouveau)
- `docs/tests.md`

## Revue + QA (24/12/2026)

**Verdict : vert.** Le numéro tient sur une ligne à police normale, partout. Restent la CI complète et la validation des captures par le porteur (CA6).

### Tests
Chiffres dans la fiche du BUG-034 (même passage). `reserver-sans-compte` en entier : 121 réussis, 39 sautés, aucun échec.

### Critères d'acceptation
- CA1 à CA3, CA5 : ✅ tests BUG-035, et mesure de plus décrite ci-dessous.
- CA4 : ✅ à 320 px et 200 %, le numéro prend deux lignes, sans débordement ni défilement. Point admis par le critère.
- CA6 : ⚠️ suite complète en CI ; captures à valider par le porteur.

### Mesure de plus
Trois thèmes, `fr` et `ar`, 320, 375 et 1280 px, police normale et à 200 %, numéro marocain et étranger, un ou deux rappels, Chromium et WebKit :
- police normale : une seule ligne dans tous les cas ;
- aucun débordement, défilement horizontal, point seul ou du mauvais côté ; chiffres de gauche à droite ;
- arbre d'accessibilité : phrase d'un seul tenant, numéro présent une seule fois ;
- à 200 % : une ligne à 1280 px, deux à 320 px, une ou deux à 375 px selon le numéro et le thème.

### Revue de code
Aucune remarque. La ponctuation est prise dans la phrase traduite, aucun texte n'est recopié.

### Contre-épreuve
Bloc `inline-block` retiré : les 4 tests BUG-035 lancés échouent (`fr` et `ar`, Chromium et WebKit téléphone). Annulée, site reconstruit.

### Non vérifié
- Appareil réel, TalkBack et VoiceOver.
