# Ticket 050 — P10 : effacer le message de réussite quand le choix change

- **Statut** : en revue
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 032-z (fusionné)
- **Besoins** : règle de conception 3 (un écran, une action)
- **Recette PO** : requise
- **Branche** : `fix/050-p10-effacer-message-reussite`

## Besoin (porteur)
Réserve de la recette PO du ticket 032-z (18/12/2026), priorité basse : après « Appliquer », cocher une autre carte laisse « Thème … appliqué » au-dessus d'une autre carte cochée et d'un bouton « Appliquer ce thème » : deux messages qui se contredisent en apparence.

## Objectif
Le message de réussite disparaît dès que le choix change.

## Critères d'acceptation
- CA1 : après « Appliquer », cocher une autre carte fait disparaître le message `proTheme.applied`.
- CA2 : recocher la carte du thème actuel ne le fait pas revenir ; « C'est votre thème actuel. » s'affiche comme à l'arrivée.
- CA3 : le focus reste sur la carte cochée (pas de saut de focus quand le message disparaît) ; rien n'est annoncé par le lecteur d'écran à ce moment.
- CA4 : test Playwright `fr` et `ar` ; aucun texte nouveau.

## Réalisation
18/12/2026, developpeur.

**Ce qui a été fait.** Dans `ThemePicker`, cocher une carte passe par `selectTheme` : si la dernière réponse du serveur est une réussite, son numéro est retenu comme « effacé » (`dismissedAnswer`) et le message `proTheme.applied` n'est plus affiché. Il ne revient pas quand on recoche le thème actuel (CA2) ; seule une nouvelle réponse du serveur (nouvel « Appliquer ») en affiche un autre. Le message d'erreur `proTheme.error` n'est pas touché (hors périmètre : le choix reste coché après un échec, le message reste juste). Aucun texte nouveau, aucune clé nouvelle.

**CA3.** Le focus est sur le bouton radio coché au moment où le message disparaît : il n'est pas déplacé. Une zone `role=status` retirée de la page n'est pas lue par les lecteurs d'écran ; rien n'est annoncé.

**Fichiers.**
- `apps/web/src/app/(app)/pro/(espace)/reglages/theme/theme-picker.tsx` : `dismissedAnswer`, `selectTheme`, condition d'affichage du message.
- `e2e/tests/menu-theme.spec.ts` : test « après « Appliquer », cocher une autre carte efface le message de réussite (050) », en `fr` et `ar` (CA1 à CA4) ; au clavier (Espace), pour vérifier le focus aussi dans WebKit.
- `e2e/tests/captures-050.spec.ts` : captures avant/après (ne tournent qu'avec `CAPTURES_DIR`).

**Test d'abord.** Le test 050 a échoué avant la correction (4 échecs sur Chromium téléphone et ordinateur, `fr` et `ar` : le message restait affiché), puis passe après.

**Comment tester.** `pnpm --filter @rdv/web build:e2e`, puis depuis `e2e/` : `E2E_PORT=3511 pnpm exec playwright test menu-theme`. À la main : P10, cocher Encre, « Appliquer ce thème », puis cocher Argile : le message vert disparaît ; recocher Encre : « C'est votre thème actuel. », sans message vert.

**Captures** (`docs/captures/050/`, ignoré par Git) : `avant/` et `apres/`, `p10-{fr,ar}-{telephone,ordinateur}.png`, état « Encre appliqué, puis Argile cochée ».

**Résultats.** `pnpm check` vert (unitaires et intégration : 1876 tests). `menu-theme` + `captures-050` sur les quatre projets : 92 réussis, 12 sautés (captures hors Chromium, test clavier existant sauté sur WebKit), 0 échec.

**Points d'attention pour la revue.**
- Quand le message disparaît, les cartes remontent de la hauteur du message (sur téléphone, la carte cochée bouge sous le doigt). C'est le comportement demandé (CA1) ; pas de place réservée, pour rester simple.
- Le test e2e coche les cartes au clavier (Espace sur le bouton radio), pas au toucher : Safari ne donne pas le focus à un bouton radio touché, ce qui rendrait CA3 invérifiable dans WebKit.
- Non vérifié sur l'appareil de test (téléphone du porteur) ; captures Chromium seulement.

## Revue + QA

## Recette PO

## PR
