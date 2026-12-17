# BUG-007 — P3 « Vos créneaux » : à 320 px et police à 200 %, les mots longs de l'encadré des erreurs dépassent du cadre (« Nuit et safran », « Encre »)

- **Statut** : en revue (développeur, 17/12/2026)
- **Gravité** : cosmétique (rien ne casse, la page ne défile pas de côté, mais la fin de certains mots est coupée par le bord de l'encadré)
- **Trouvé le** : 16/12/2026, par le développeur du ticket 041, confirmé et mesuré par la revue + QA du ticket 041
- **Tickets liés** : 010 (écran P3), 041 (espaces insécables du français : ne crée pas le défaut, voir « Obtenu »)
- **Branche** : `fix/BUG-007-encadre-erreurs-p3` (nom donné au lancement de la correction)

## Étapes pour reproduire
1. Se connecter comme professionnel, thème « Nuit et safran » (ou « Encre »), français.
2. Téléphone de 320 px de large, police à 200 % (`html { font-size: 200% }`, ou taille de texte maximale du système).
3. P3 « Vos créneaux » : le mercredi, ajouter deux plages qui se chevauchent, puis « Enregistrer ».
4. Regarder l'encadré « Vérifiez vos créneaux : » en haut de la page.

## Attendu
Tout le texte des liens de l'encadré reste dans le cadre rose, sans lettre coupée (règle d'accessibilité « Courant » du `CLAUDE.md` : utilisable avec une police très agrandie).

## Obtenu
Mesure faite par la QA (Chromium téléphone, 320 px, 200 %), bord droit de l'encadré à 288 px :

| Thème | « Le mercredi : » | « deux plages » | « chevauchent. » |
|---|---|---|---|
| Argile | 283 (dans le cadre) | dans le cadre | 290 (2 px de trop) |
| Nuit et safran | 316 (28 px de trop) | 301 (13 px de trop) | 317 (29 px de trop) |
| Encre | 302 (14 px de trop) | 289 (1 px de trop) | 308 (20 px de trop) |

Capture : `p3-B-nuit-et-safran-fr-320px-200pc-encadre.png` du ticket 041 (non versionnée) : « Le mercred… », « deux plage… », « chevauche… » coupés au bord.

Mesures identiques avec des espaces ordinaires à la place des espaces insécables : le défaut existait avant le ticket 041. La colonne du texte prend la largeur du mot le plus long qu'on ne peut pas couper (« chevauchent. »), plus large que la place disponible ; « Le mercredi : » (1 px de moins) tient dans cette colonne déjà trop large, il ne l'élargit pas. Le test de débordement de `vos-creneaux.spec.ts` reste vert parce que la page elle-même ne défile pas de côté (`scrollWidth` = 320).

## Piste
`apps/web/src/app/(app)/pro/(espace)/creneaux/slots-form.tsx`, `ErrorSummary` et les liens de la liste (`inline-flex … font-semibold`) : permettre de couper un mot trop long (`[overflow-wrap:anywhere]` sur la colonne ou les liens, comme dans `agenda-day-list.tsx`), ou réduire l'écart icône-texte et les marges intérieures sous une certaine largeur. Avis du designer souhaitable sur la coupure d'un mot au milieu (préférable à un texte rogné).

Test qui doit échouer avant la correction : à 320 px et 200 %, Nuit et safran, fr, pour chaque ligne de chaque lien de l'encadré, le bord droit du texte ≤ bord droit de l'encadré (mesure par `Range.getClientRects()`, pas seulement `scrollWidth` de la page).

## Correction
- **Cause** : dans `ErrorSummary`, la colonne du texte (`flex min-w-0 flex-col`) ne pouvait pas couper un mot. Les liens sont des `inline-flex` : leur texte forme un élément flexible dont la largeur minimale est celle du mot le plus long (« chevauchent. »). À 320 px et 200 %, ce mot est plus large que la place laissée par l'icône, l'écart et les marges : il élargit la colonne, et la fin des mots sort du cadre (le cadre a `overflow` visible, la page ne défile pas, d'où le test de `scrollWidth` resté vert).
- **Correction** (`slots-form.tsx`, `ErrorSummary` seulement) :
  1. `hyphens-auto [overflow-wrap:anywhere]` sur la colonne du texte (comme le titre de P3 et `agenda-day-list.tsx`) : un mot trop long se coupe, avec un trait d'union quand le navigateur sait couper la langue (« che-vauchent. »), sinon n'importe où ; il ne dépasse plus.
  2. L'écart icône-texte et les marges intérieures gauche-droite du cadre ne grandissent plus au-delà de leur taille à 100 % : `gap-[min(0.625rem,10px)]` et `px-[min(0.875rem,14px)]` au lieu de `gap-2.5` et `px-3.5`. À 100 %, valeurs identiques (10 px et 14 px) ; à 200 %, la colonne gagne 38 px, ce qui évite un point seul sur sa ligne (« vauchent » / « . ») qu'on obtenait avec le seul point 1.
- **Ne change pas** : les textes (aucune clé), les couleurs, la bordure, l'icône, l'affichage à taille de police normale (captures « ordinateur » et « 375 px » identiques avant/après).

## Tests
- Test reproducteur ajouté dans `e2e/tests/vos-creneaux.spec.ts` (« encadré des erreurs à 320 px et 200 %, {thème} : tout le texte reste dans le cadre (fr et ar) »), un par thème : 320 px, police à 200 %, mercredi avec deux plages qui se chevauchent et dimanche avec une fin avant le début, puis pour chaque ligne de chaque texte de l'encadré (`Range.getClientRects()`) : bord gauche et bord droit dans l'intérieur du cadre (sans bordure ni marge intérieure, tolérance 0,5 px), en français et en arabe ; plus l'absence de défilement de côté.
  - **Avant la correction** : rouge dans Chromium et WebKit (téléphone) pour les trois thèmes en français (ex. Nuit et safran : « Le mercredi : deux plages se chevauchent. » jusqu'à 317 px pour un intérieur qui s'arrête à 260 px ; Argile : 290 px). L'arabe passait déjà.
  - **Après** : vert dans les quatre projets.
- `pnpm check` : vert (format, lint, types ; tests unitaires et d'intégration : racine 55, i18n 104, domain 419, integrations 82, db 159, jobs 2, web 338, soit 1 159 ; build).
- e2e liés au ticket (décision 43), `E2E_PORT=3420` : `vos-creneaux` dans chromium-phone, chromium-desktop, webkit-phone et webkit-desktop → 122 réussis, 2 sautés (prévus), 0 échec. Lors d'un premier passage, le nouveau test Nuit et safran a échoué une fois dans webkit-phone sous charge (détail non conservé) ; non reproduit seul (6 répétitions vertes) ni au passage complet suivant. Ajout de `test.slow()` (deux connexions dans le même test) et d'une attente du chargement des polices avant la mesure. La suite e2e complète est laissée à la CI.

## Captures (avant / après)
Dossier `docs/captures/BUG-007/avant/` et `docs/captures/BUG-007/apres/` (non versionné, copié aussi dans le dossier principal du dépôt pour ne pas disparaître avec le worktree). Chromium, trois thèmes, fr et ar :
- `p3-encadre-telephone-320px-200pc-{argile|nuit-et-safran|encre}-{fr|ar}.png` : le défaut (avant : « chevauchent. », « Le mercredi : » coupés au bord) et la correction ;
- `p3-encadre-telephone-375px-…` et `p3-encadre-ordinateur-…` : taille de police normale, aucun changement attendu.
Commande : `CAPTURES_DIR=<dossier> pnpm exec playwright test captures-bug007 --project=chromium-phone --project=chromium-desktop` depuis `e2e/` (nouveau fichier `e2e/tests/captures-bug007.spec.ts`, sauté sans `CAPTURES_DIR`).

## Comment tester
- Test ciblé : depuis `e2e/`, `pnpm exec playwright test vos-creneaux -g "encadré des erreurs à 320"` (site construit).
- Sur l'appareil de test : téléphone du porteur, taille de texte maximale, thème « Nuit et safran », étapes ci-dessus. **Non vérifié sur appareil.**

## Fichiers modifiés
- `apps/web/src/app/(app)/pro/(espace)/creneaux/slots-form.tsx` (`ErrorSummary`)
- `e2e/tests/vos-creneaux.spec.ts` (test reproducteur, trois thèmes)
- `e2e/tests/captures-bug007.spec.ts` (nouveau, captures sur demande)
- `docs/tickets/BUG-007-p3-encadre-erreurs-deborde.md`

## Réalisation (17/12/2026, développeur)
- **Fait** : voir « Correction » et « Tests ».
- **Conditions de vérification** : thème (les trois, test et captures), police agrandie (200 %), petit écran (320 px et 375 px), fr et ar ; hors ligne et chargement non touchés (seul l'encadré des erreurs change).
- **Points d'attention pour la revue** :
  - Avis du designer souhaitable (la fiche le demandait) sur la coupure d'un mot au milieu, avec trait d'union (« cré-neaux », « che-vauchent. ») à 320 px et 200 %, et sur le plafond de l'écart et des marges intérieures à leur taille de 100 % quand la police est agrandie (valable à toutes les largeurs).
  - La coupure avec trait d'union dépend du navigateur (dictionnaires de césure) : sans eux, le mot se coupe sans trait d'union ; il ne dépasse dans aucun cas.

## Revue + QA (JJ/MM/AAAA)
