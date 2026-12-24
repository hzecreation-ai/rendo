# BUG-035 — Sur C3, le numéro de la phrase des rappels se coupe sur deux lignes

- **Statut** : à corriger
- **Gravité** : mineure (le numéro est juste et complet, mais difficile à relire, surtout en arabe)
- **Taille** : S
- **Étape** : 4 — Le client réserve
- **Trouvé le** : 24/12/2026, par l'avis du designer et la recette PO du ticket 027-x
- **Tickets liés** : 015 (écran C3), 027-x (constat ; défaut antérieur à ce ticket), 027-a (même besoin déjà réglé sur l'écran du code), BUG-033 (numéro dans les **champs** à 200 % : autre défaut, autres fichiers)
- **Branche** : `fix/BUG-035-numero-coupe-rappels-c3`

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
- [ ] CA1 : à police normale, `fr` et `ar`, à 320 px, 360 px et 1280 px, le numéro tient sur une seule ligne, pour `remindersInfo` et `remindersInfoHourOnly`.
- [ ] CA2 : même résultat avec un numéro étranger (« +33 6 45 12 98 70 »).
- [ ] CA3 : le point final n'est jamais seul au début d'une ligne.
- [ ] CA4 : à 200 %, à 320 px, aucun débordement ni défilement horizontal. Le numéro peut se couper seulement s'il est plus large que la ligne.
- [ ] CA5 : le numéro se lit de gauche à droite en arabe ; textes et contenu lu par un lecteur d'écran inchangés.
- [ ] CA6 : `pnpm check` et `pnpm test:e2e` verts ; captures avant/après (`fr` à 320 px, `ar` à 320 px et sur ordinateur) validées par le porteur.

Test à écrire d'abord et à voir échouer : CA1 en arabe à 1280 px et en français à 320 px, avec un numéro fixe, en comptant les lignes occupées par le numéro (`getClientRects` sur son texte), après `document.fonts.ready`.

## Correction

## Tests

## Comment tester
- Test ciblé :
- Sur l'appareil de test : réserver depuis le téléphone, en français puis en arabe, et relire la phrase des rappels.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
