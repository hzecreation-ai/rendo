# Ticket 050 — P10 : effacer le message de réussite quand le choix change

- **Statut** : terminé — fusionné dans develop (18/12/2026, PR #79)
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

## Revue + QA (18/12/2026)

**Verdict : vert**. Les quatre critères sont tenus ; la correction est petite et lisible ; le test e2e attrape les deux façons plausibles de rater le ticket.

### Suite complète
- Commande : `pnpm check` (worktree `qa/050`) : vert, 1876 tests (scripts 71, i18n 165, domain 529, integrations 130, db 262, web 679, jobs 40), 0 échec, build réussi.
- e2e liés : `pnpm --filter @rdv/web build:e2e` puis, depuis `e2e/`, `E2E_PORT=3531 pnpm exec playwright test menu-theme` : 88 réussis, 8 sautés (tests clavier et captures prévus hors WebKit ou hors CI), 0 échec. Test 050 rejoué seul `--repeat-each=3` : 24/24.

### Critères d'acceptation
- CA1 : ✅ test e2e 050 (fr, ar, 4 projets) ; captures `avant/` et `apres/` regardées (téléphone fr, ordinateur ar) : le message vert n'est plus au-dessus de « Appliquer ce thème ».
- CA2 : ✅ même test : recocher Encre → « C'est votre thème actuel. », aucun bouton, aucun `role="status"`.
- CA3 : ✅ focus gardé sur le bouton radio coché (test, au clavier) ; mesure QA au clic aussi : Chromium, focus sur le bouton radio après disparition du message. Rien d'annoncé : la zone est retirée, pas vidée (lecture du code). Lecteur d'écran réel non essayé.
- CA4 : ✅ test en `fr` et `ar` ; aucun fichier de traduction dans le diff.

### Conditions de vérification
- Saut de mise en page (mesure QA, essai temporaire non versionné, carte Argile cliquée après « Appliquer ») : les cartes remontent de la hauteur du message plus l'écart, sans défilement : téléphone fr −93 px (Chromium et WebKit), ar −73,5 px (Chromium) / −99 px (WebKit) ; ordinateur −70,5 px (fr) / −73,5 px (ar). La carte touchée bouge sous le doigt après l'appui ; aucun risque de second appui sur une autre carte, puisque le saut suit l'appui. Comportement voulu (fiche, « Points d'attention ») ; à juger par le PO à la recette.
- Petit écran, police à 200 %, trois thèmes, fr/ar : tests 032-z de `menu-theme` repassés, verts. Hors ligne et erreur : inchangés (le message d'erreur n'est pas effacé, voulu et écrit dans la fiche).

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- Safari (WebKit), au clic ou au toucher : le focus finit sur `body` après le changement de carte. Vérifié par la QA que c'est le comportement de Safari indépendamment du ticket (même résultat sans aucun message à l'écran : Safari ne donne jamais le focus à un bouton radio cliqué). D'où le test au clavier : choix justifié.
- `theme-picker.tsx` : `dismissedAnswer` retient un numéro de réponse plutôt qu'un booléen ; c'est ce qui permet à un nouvel « Appliquer » de réafficher un message sans remise à zéro. Clair et commenté.

### Petites corrections faites par la QA (commit séparé)
- (aucune)

### Tests ajoutés par la QA
- (aucun) ; cas T050-01 ajouté à `docs/tests.md` (7.35).

### Contre-épreuves
- A : `&& answerCount !== dismissedAnswer` retiré de la condition d'affichage → site reconstruit, test 050 : 8 échecs sur 8, tous sur la ligne CA1 (« Expected: 0, Received: 1 ») ; annulé.
- B : condition remplacée par `&& !isChangePending` (message rendu dès que le choix redevient le thème actuel) → 8 échecs sur 8, tous sur la ligne CA2 ; annulé.
- `git status` vide ensuite ; site reconstruit propre, test rejoué vert.

### Non vérifié
- Non vérifié sur l'appareil de test (téléphone du porteur, appli) ni avec un lecteur d'écran réel (TalkBack, VoiceOver).
- Captures Chromium seulement (celles du développeur).

## Recette PO

18/12/2026, product-owner. **Sur dossier**, lecture de la Réalisation, de la Revue + QA verte (18/12/2026) et des captures `docs/captures/050/` (avant et après, fr et ar, téléphone et ordinateur). Écrans validés par le porteur.

**Verdict : accepté.**

- CA1 : sur la capture « après » (Encre appliqué, puis Argile cochée), plus de message vert ; restent la carte cochée, le badge « Thème actuel » sur Encre et le bouton « Appliquer ce thème » : l'écran ne se contredit plus et garde une seule action principale (règle de conception 3).
- CA2 et CA3 : comportement décrit conforme à la fiche ; disparition silencieuse et sans saut de focus : c'est ce qu'il faut, le professionnel a lui-même changé son choix, il n'y a rien à lui annoncer.
- CA4 : aucun texte nouveau, aucune clé nouvelle : conforme.
- **Cartes qui remontent quand le message disparaît** (téléphone) : accepté sans ticket. Le décalage (70 à 99 px mesurés par la QA) n'a lieu qu'une fois, juste après un toucher, et ne provoque pas de second choix involontaire : le saut suit l'appui, et appliquer demande un second geste sur le bouton. À rouvrir si le porteur le remarque sur son téléphone.
- Reste écrit : **non vérifié sur l'appareil de test**.

## PR
