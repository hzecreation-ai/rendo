# BUG-027 — Test e2e instable : P6 à 320 px et police à 200 %, mise en page mesurée avant que la barre du bas ne se décolle (WebKit, CI)

- **Statut** : à corriger
- **Gravité** : mineure (test instable ; rien de faux dans le produit)
- **Trouvé le** : 23/12/2026, par QA du ticket 057
- **Tickets liés** : 057 (vu sur sa PR #113), 034 (P6, messages WhatsApp), 009 (`useIsBarSticky`)
- **Branche** : `fix/BUG-027-e2e-police-200-barre-collante`

## Étapes pour reproduire
1. CI, run 51418203202, 1er essai, `e2e partie 6/12` : `etat-des-rappels.spec.ts:322` « fr : 320 px et police à 200 % : rien de coupé @reminders-on », projet `webkit-phone-views-off`. Vert à la relance et aux cinq autres runs de la PR #113.
2. En local (QA 057), 200 répétitions sur `webkit-phone-views-off` (`--repeat-each=40`, puis `--repeat-each=60 --workers=8`) : toutes vertes. Non reproduit tel quel.
3. Mécanisme reproduit en local par une sonde temporaire (annulée) : attendre l'hydratation (`[data-cancel-trigger][data-hydrated]`), poser `font-size: 200%`, puis mesurer **dans la même tâche** : la barre du bas est encore collante (`sticky bottom-0`) et le lien « Annuler le rendez-vous » occupe y = 452 à 608 alors que le titre `h1` va de 145 à 505 : superposés. 200 ms plus tard, la barre n'est plus collante et `layoutProblems` est vide.

## Attendu
Le test mesure la mise en page une fois que la page a réagi à la police à 200 %.

## Obtenu
```
+   "superposés : h1# « عبد الرحمان بن عبد الله الإدري » / a# « Annuler le rendez-vous »",
+   "superposés : p# « RéservéMessage en échec » / a# « Annuler le rendez-vous »",
  > 332 |       expect(await layoutProblems(page)).toEqual([]);
```
(Rapport `rapport-e2e-partie-6` du run 51418203202, gardé 3 jours.)

## Piste
`useIsBarSticky` (`apps/web/src/components/browser-state.ts`) rend la barre collante si l'écran fait au moins 30 em de haut. Avant la police à 200 % : 640 / 16 = 40 em, barre collante ; après : 640 / 32 = 20 em, barre en fin de contenu. Le passage se fait par un `ResizeObserver` puis un nouveau rendu React, donc **après** l'ajout du style. Le test appelle `layoutProblems` aussitôt après `page.addStyleTag` : si le rendu n'a pas encore eu lieu (machine chargée, hydratation finie avant l'ajout du style), la barre collante recouvre le titre. En local, l'hydratation finit le plus souvent après l'ajout du style : la barre n'a jamais été collante, d'où l'absence d'échec.

Correction proposée (test seulement) : attendre l'état stable avant de mesurer, par exemple `await expect.poll(() => layoutProblems(page)).toEqual([])`, ou attendre l'hydratation puis que la barre ne soit plus collante. Même motif ailleurs (police à 200 % puis mesure immédiate sur un écran qui utilise `useIsBarSticky` : P2 profil, P3 créneaux, P4 lien) : à passer en revue dans le même correctif. Ne pas changer le produit : la transition dure une image.

Test qui doit échouer avant : la sonde de l'étape 3 (mesure dans la même tâche que l'ajout du style, après hydratation).

## Correction

## Tests

## Comment tester
- Test ciblé : `E2E_SKIP_BUILD=1 E2E_PORT=3175 pnpm test:e2e etat-des-rappels.spec.ts:322 --project=webkit-phone-views-off --repeat-each=40` (après `pnpm --filter @rdv/web build:e2e`), puis la CI de la PR (plusieurs runs).
- Sur l'appareil de test : sans objet (test seulement).

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
