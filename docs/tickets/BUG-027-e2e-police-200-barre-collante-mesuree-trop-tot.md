# BUG-027 — Test e2e instable : P6 à 320 px et police à 200 %, mise en page mesurée avant que la barre du bas ne se décolle (WebKit, CI)

- **Statut** : en revue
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
Cause confirmée (23/12/2026) : celle de la « Piste ». La barre du bas (`useIsBarSticky`) ne cesse d'être fixée qu'à la notification de son `ResizeObserver` qui suit l'ajout du style, puis au rendu React ; une mesure faite avant voit la barre fixée posée sur le titre. Rien à changer dans le produit.

Correction côté tests seulement :
- Nouvelle aide `enlargeText(page)` dans `e2e/tests/support/page-checks.ts` (avec la constante `LARGE_TEXT_CSS`) : elle ajoute la police à 200 % puis attend le tour de notification des `ResizeObserver` qui suit. Un `ResizeObserver` créé après celui de la page est notifié dans le même tour, après lui (ordre de création), donc après le rendu React que `useSyncExternalStore` fait aussitôt (microtâche). Sa première notification arrive toujours : pas d'attente sans fin, même si la taille de la page ne change pas. Pas de `waitForTimeout`.
- Préféré à un `expect.poll` sur `layoutProblems` : une seule aide pour toutes les mesures qui suivent (`layoutProblems`, `horizontalOverflow`, `brokenWords`, mesures propres à un test), et pas de risque de masquer un vrai chevauchement qui finirait par disparaître.
- Même motif passé en revue : l'aide remplace `addStyleTag` à 200 % dans les specs des écrans qui utilisent `useIsBarSticky` ou qui mesurent aussitôt après : P2 (`votre-profil`, `numero-sans-whatsapp`), P3 (`vos-creneaux`), P4 (`votre-lien`), P6 (`etat-des-rappels`, `rendez-vous-pro`), P8 (`supprimer-un-client`), réglages (`votre-compte`, `supprimer-son-compte`, `notifications`, `menu-theme`), C1 à C3 (`choisir-un-creneau`, `reserver-sans-compte`), C4 et C7 (`votre-rendez-vous`, `mes-rendez-vous`, `supprimer-compte-client`). `enlargeFont` (`support/message-layout.ts`, BUG-021) passe aussi par l'aide, ce qui couvre ses appelants (dont `pro-connexion`, `compte-client-email`, `compte-client-google`, `preuve-du-numero`, `reglages-whatsapp`) sans toucher à ces specs.
- Les attentes explicites déjà en place (`votre-rendez-vous` : barre non `sticky` ; `reserver-sans-compte` : `position: static`) sont gardées : elles vérifient le résultat attendu.
- Non touchés, comme demandé : `ajouter-adresse.spec.ts` et les specs de connexion (`pro-connexion`, `compte-client-connexion`, `connexion-whatsapp-pro`) ; ni les `captures-*.spec.ts` (outils de captures, pas de mesure) ni les autres écrans sans barre collante (agenda, présentation, confidentialité…).
- Règle ajoutée dans `docs/tests.md`, partie 1.2 : « Police à 200 % puis mesure ».

## Tests
- **Sonde « avant »** (temporaire, jamais committée ; `etat-des-rappels.spec.ts:322`, `webkit-phone-views-off`, `--repeat-each=3`) : attendre `[data-cancel-trigger][data-hydrated]`, ajouter le style et mesurer **dans la même tâche** : **6 échecs sur 6**, `h1` et lien « Annuler le rendez-vous » superposés.
- **Sonde « après »** (même endroit, corps de `enlargeText` avec une mesure glissée entre l'ajout du style et l'attente ; `webkit-phone-views-off` et `chromium-phone-views-off`, `--repeat-each=15`) : **60 réussis sur 60**, avec à chaque fois superposition dans la même tâche (course bien armée) puis plus aucune après l'attente, et `layoutProblems` vide.
- Test du bug, corrigé : `etat-des-rappels.spec.ts:322`, WebKit et Chromium téléphone (`-views-off`), `--repeat-each=40 --workers=8` : **160 réussis, 0 échec**.
- Specs touchés et appelants de `enlargeFont` (21 specs, tous les projets, 12 workers, `E2E_PORT=3246`) : 1751 réussis, 163 sautés, 42 échecs, presque tous en `webkit-desktop` (axe en dépassement de temps, `toHaveURL`), sans lien avec la police : poste chargé. **Rejoués seuls** (`--last-failed --workers=4`) : **42 réussis sur 42**.
- Tests de police agrandie et de petit écran des 16 specs modifiés (`--grep "200|police|petit écran|320"`, `webkit-phone` et `webkit-phone-views-off`, `--repeat-each=5 --workers=6`) : **400 réussis, 75 sautés (projets sans objet), 0 échec**.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck` : verts.
- Aucun code du produit modifié : pas de test unitaire ni d'intégration à ajouter ; suite complète non lancée (consigne : e2e concernés seulement).

## Comment tester
- Test ciblé : `E2E_SKIP_BUILD=1 E2E_PORT=3175 pnpm test:e2e etat-des-rappels.spec.ts:322 --project=webkit-phone-views-off --repeat-each=40` (après `pnpm --filter @rdv/web build:e2e`), puis la CI de la PR (plusieurs runs).
- Sur l'appareil de test : sans objet (test seulement).

## Fichiers modifiés
- `e2e/tests/support/page-checks.ts` : `LARGE_TEXT_CSS`, `enlargeText`
- `e2e/tests/support/message-layout.ts` : `enlargeFont` passe par `enlargeText`
- `e2e/tests/` : `choisir-un-creneau`, `etat-des-rappels`, `menu-theme`, `mes-rendez-vous`, `notifications`, `numero-sans-whatsapp`, `rendez-vous-pro`, `reserver-sans-compte`, `supprimer-compte-client`, `supprimer-son-compte`, `supprimer-un-client`, `vos-creneaux`, `votre-compte`, `votre-lien`, `votre-profil`, `votre-rendez-vous` (`.spec.ts`)
- `docs/tests.md` : règle « Police à 200 % puis mesure » (partie 1.2)
- `docs/tickets/BUG-027-e2e-police-200-barre-collante-mesuree-trop-tot.md`

## Revue + QA (JJ/MM/AAAA)
