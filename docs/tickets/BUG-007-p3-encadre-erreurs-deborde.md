# BUG-007 — P3 « Vos créneaux » : à 320 px et police à 200 %, les mots longs de l'encadré des erreurs dépassent du cadre (« Nuit et safran », « Encre »)

- **Statut** : à corriger
- **Gravité** : cosmétique (rien ne casse, la page ne défile pas de côté, mais la fin de certains mots est coupée par le bord de l'encadré)
- **Trouvé le** : 16/12/2026, par le développeur du ticket 041, confirmé et mesuré par la revue + QA du ticket 041
- **Tickets liés** : 010 (écran P3), 041 (espaces insécables du français : ne crée pas le défaut, voir « Obtenu »)
- **Branche** : `fix/BUG-007-p3-encadre-erreurs-deborde`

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

## Tests

## Comment tester
- Test ciblé : `vos-creneaux.spec.ts`, test de petit écran de l'encadré (à ajouter).
- Sur l'appareil de test : téléphone du porteur, taille de texte maximale, thème « Nuit et safran », étapes ci-dessus.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
