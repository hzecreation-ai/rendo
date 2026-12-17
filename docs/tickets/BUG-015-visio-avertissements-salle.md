# BUG-015 — Salle de visio : un avertissement disparaît trop tôt ou n'apparaît pas à l'arrivée

- **Statut** : corrigé — fusionné dans develop (2026-12-17, PR #62)
- **Gravité** : mineure (visio encore cachée par l'interrupteur `VIDEO_VISIBLE` ; à corriger avant de l'allumer, ticket 022-z)
- **Trouvé le** : 17/12/2026, par la QA du ticket 022-e (lecture de code, points M2 et M3) ; réserve de la recette PO du 022-e
- **Tickets liés** : 022-e (écran C5, états d'erreur), 022-z (essais réels)
- **Branche** : `fix/BUG-015-visio-avertissements-salle`

## Pourquoi c'est important pour l'utilisateur
Sur un réseau mobile faible (cas visé par le produit), la personne doit savoir **pourquoi** on ne l'entend pas ou pourquoi l'image se fige. Un avertissement qui disparaît alors que le problème reste, ou qui n'apparaît pas, la laisse parler dans le vide.

## Cas 1 (M2) : le bandeau « micro ou caméra » s'efface alors que le micro reste en échec

### Étapes pour reproduire
1. Dans la salle, le micro ne s'allume pas (occupé par une autre appli) : le bandeau `video.error.deviceUnavailable` s'affiche.
2. Couper ensuite la caméra avec succès.

### Attendu
Le bandeau reste tant que le micro **ou** la caméra est en échec. Il ne disparaît que quand l'appareil en échec s'allume, ou quand la personne coupe elle-même cet appareil-là.

### Obtenu
Le bandeau disparaît dès que l'action sur **l'autre** appareil réussit (`apps/web/src/video/video-room.tsx`, `toggleMicrophone` / `toggleCamera` : un seul état pour les deux appareils).

### Piste
Un état d'échec par appareil ; le bandeau s'affiche si l'un des deux est en échec. Aucun texte nouveau (`video.error.deviceUnavailable`).

## Cas 2 (M3) : connexion déjà faible à l'arrivée, pas de bandeau

### Étapes pour reproduire
1. Entrer dans la salle avec une connexion déjà faible.
2. La qualité ne change pas pendant un moment.

### Attendu
Le bandeau `video.network.weak` (ou `video.network.weakOther` pour l'autre) s'affiche dès l'arrivée, avec les mêmes règles qu'ensuite (retiré après 5 s de bonne connexion).

### Obtenu
Seuls les changements de qualité sont écoutés (`useIsWeakConnection`), pas la qualité au montage : le bandeau n'apparaît qu'au premier changement.

### Piste
Lire la qualité actuelle au montage, puis écouter les changements. Aucun texte nouveau.

## Correction
Réalisée le 17/12/2026 (développeur). Aucun texte nouveau, aucune clé nouvelle, aucune dépendance nouvelle.

- **Cas 1 (M2)** : un état d'échec **par appareil** (`video-device-failures.ts`, règles pures). Un appui réussi sur Micro (allumé ou coupé par la personne) ne sort que le micro de l'échec ; idem pour la caméra ; un appui raté met cet appareil en échec. Le bandeau `video.error.deviceUnavailable` s'affiche tant que l'un des deux est en échec.
- **À l'entrée** (`video-prejoin.tsx`) : le micro et la caméra sont maintenant allumés **chacun à part**, et leur échec noté à part. Changement de comportement à noter : avant, si le micro échouait, la caméra n'était même pas essayée ; maintenant elle l'est (la personne entre avec son image si la caméra répond). `video-call.tsx` transmet l'état par appareil à la salle (`initialDeviceFailures`).
- **Cas 2 (M3)** : `watchWeakConnection` (`video-connection.ts`, testé avec de fausses minuteries) lit la qualité **actuelle** de la personne au montage, puis écoute ses changements ; mêmes règles qu'avant (bandeau dès « faible » ou « perdue », retiré après 5 s de bonne connexion, pas de clignotement). `useIsWeakConnection` (`video-room.tsx`) n'est plus qu'un branchement sur cette fonction.

### Fichiers modifiés
- `apps/web/src/video/video-device-failures.ts` (nouveau) et `video-device-failures.test.ts` (nouveau, 6 tests).
- `apps/web/src/video/video-connection.ts` (`watchWeakConnection`, `QualitySource`) et `video-connection.test.ts` (6 tests ajoutés).
- `apps/web/src/video/video-room.tsx`, `video-prejoin.tsx`, `video-call.tsx` (branchements).
- Aucune page `page.tsx` touchée (BUG-013 en parallèle).

### Contre-épreuves
- Lecture de la qualité à l'arrivée retirée de `watchWeakConnection` → 4 tests rouges (dont « qualité déjà faible à l'arrivée »).
- Succès sur un appareil qui efface tous les échecs (l'ancien comportement) → 4 tests rouges (dont « micro en échec puis caméra coupée avec succès : le bandeau reste »).
- Code restauré ensuite.

### Résultats
- `pnpm check` : **vert**, 1 607 tests (racine 71, i18n 145, domain 478, integrations 125, db 216, web 532, jobs 40), build.
- E2E sur ce poste (`E2E_PORT=3271`, `visio-erreurs`, `visio.spec` et `rejoindre-la-visio`, `chromium-phone-views-off` et `chromium-desktop-views-off`) : premier passage à 4 workers, **66 verts**, 30 rouges, 2 sautés ; rejeu des 30 à 2 workers : **4 verts** (« lien inconnu » et « cloisonnement »), 26 rouges. **Aucun de ces échecs ne vient de la correction** : soit la salle LiveKit ne s'ouvre pas sur ce poste (« Micro » introuvable dans la salle, problème connu de Docker Desktop), soit la base partagée a été coupée pendant les essais (`sql-runner` en échec, `Connection terminated`, P1001 au démarrage). « Avant la salle », « trop tôt », « terminé », « annulé », « navigateur » et les erreurs d'entrée sont verts. Les tests de salle sont **à confirmer par la CI** (Linux).

### Points d'attention pour la revue
- **Salle non vérifiée sur ce poste** (LiveKit sous Docker Desktop, problème connu) : le rendu du bandeau dans la salle est à confirmer par la CI Linux (tests de salle de `visio.spec` et `visio-erreurs`) ; il n'existe pas de test de bout en bout qui provoque un échec de micro ou une connexion faible (logique couverte en unitaire).
- Le changement d'entrée (caméra essayée même si le micro échoue) : à valider par la revue.
- **Non vérifié sur appareil** (micro pris par une autre appli, réseau mobile faible) : au 022-z.

### Reprise après la revue rouge (17/12/2026, développeur)
Branche mise à jour par `git merge qa/BUG-015` (passe de revue et `develop`).
- **Point important corrigé** (bandeau « connexion faible de l'autre » qui pouvait rester pour toujours) : `watchWeakConnection` annonce **toujours** l'état de départ (`onChange(isWeakConnection(qualité actuelle))`, donc `onChange(false)` pour une nouvelle écoute en bonne qualité) ; son arrêt remet l'état à « pas faible » (`onChange(false)` s'il était faible, même pendant les 5 s de retrait) ; et `useIsWeakConnection` (`video-room.tsx`) remet `weakIdentity` à `null` quand l'écoute s'arrête.
- **Remarque mineure** : la minuterie de retrait n'était déjà pas relancée à chaque bonne qualité reçue ; un test le prouve maintenant.
- Tests ajoutés ou modifiés (`video-connection.test.ts`) : « nouvelle écoute en bonne qualité → `onChange(false)` tout de suite » ; « l'autre part avec une connexion faible et revient en bonne qualité : le bandeau ne reste pas » ; « arrêt pendant les 5 s de retrait : état remis à « pas faible » » ; « bonnes qualités répétées : la minuterie de retrait n'est pas relancée ».
- Contre-épreuves, une par règle, chacune annulée ensuite : état de départ annoncé seulement s'il est faible → « nouvelle écoute en bonne qualité » rouge ; arrêt sans remise à zéro → « arrêt pendant les 5 s de retrait » rouge ; minuterie relancée à chaque bonne qualité → « bonnes qualités répétées » rouge.
- `pnpm check` : **vert**, 1 629 tests (racine 71, i18n 145, domain 478, integrations 125, db 216, web 554, jobs 40), build.
- E2E (`E2E_PORT=3271`, `visio-erreurs`) : le passage filtré « hors salle » n'a lancé que les 6 tests CA5. Ils entrent dans la salle : rouges, comme prévu sur ce poste. La base partagée a encore coupé pendant ce passage (`Connection terminated`) : pas d'autre essai. La reprise ne touche que la logique de la salle (aucune page d'avant la salle). Tests de salle **à confirmer par la CI** (Linux).

## Tests
- Unitaires : échec du micro puis caméra coupée avec succès → bandeau toujours présent ; échec du micro puis micro rallumé → bandeau retiré. Qualité « faible » au montage → bandeau présent.

## Comment tester
- `pnpm --filter @rdv/web test video-device-failures video-connection` (logique de la salle, sans navigateur) ; au 022-z, sur l'appareil de test : micro pris par une autre appli, puis couper la caméra.

## Fichiers modifiés
Voir « Correction », ci-dessus.

## Revue + QA (17/12/2026)

**Verdict : rouge** (un point important à corriger). Les deux cas sont bien corrigés et testés, mais la nouvelle `watchWeakConnection` peut laisser le bandeau « La connexion de {nom} est faible » affiché pour toujours quand l'autre revient dans la salle (régression par rapport à l'ancien code).

### Suite complète
- `pnpm check` (worktree `qa/BUG-015`, develop fusionnée, BUG-013 compris) : **vert**, 1 626 tests (racine 71, i18n 145, domain 478, integrations 125, db 216, web 551, jobs 40), 0 échec, build.
- E2E sur ce poste (`E2E_PORT=3291`, `rejoindre-la-visio` et `visio-erreurs`, `chromium-desktop-views-off`, 2 workers) : 32 verts, 5 rouges, tous dans la salle ou dus à la base (`sql-runner` en échec ; salle LiveKit qui ne s'ouvre pas sur ce poste, problème connu). « hors ligne à l'heure d'ouverture » **vert** ici.
- CI de la PR #62 (run 50118510402, tête `efb90ff`) : **toutes les vérifications réussies** (changes, check, build, integration, e2e 1/4 à 4/4, agrégat e2e ; `captures-022c` sauté, normal) ; e2e 1 764 verts, 0 rouge, 0 instable. « hors ligne à l'heure d'ouverture : pas de rechargement… » **vert sur les quatre projets** (Chromium et WebKit, téléphone et ordinateur, environ 20 s chacun).

### Critères (attendus de la fiche)
- Cas 1 (M2) : ✅ par `video-device-failures.test.ts` (échec du micro puis caméra coupée → le bandeau reste ; micro rallumé → retiré ; deux échecs) et lecture de `video-room.tsx` (mise à jour fonctionnelle de l'état, pas de valeur périmée).
- Cas 2 (M3) : ✅ pour une première arrivée (`video-connection.test.ts`, qualité « faible » ou « perdue » à l'arrivée) ; ❌ pour un **retour** de l'autre dans la salle (voir « Important »).
- Aucun texte ni clé nouveaux : ✅ (diff relu).

### Revue de code
Bloquant :
- (aucun)

Important :
- `apps/web/src/video/video-room.tsx:225-233` avec `video-connection.ts` (`watchWeakConnection`) — **bandeau « connexion faible de l'autre » qui reste pour toujours**. L'identité LiveKit est le rôle (`apps/web/src/server/video/video-entry.ts:124`) : l'autre garde la même identité quand il revient. Scénario : la connexion du client devient « perdue » (bandeau `weakOther` chez le professionnel, `weakIdentity` = rôle du client), le client sort de la salle puis revient avec un bon réseau. Le nouvel objet `Participant` relance l'écoute avec `isWeak = false` ; une bonne qualité n'appelle jamais `onChange(false)` (garde `isWeak &&`), et l'arrêt de l'ancienne écoute annule la minuterie sans remettre l'état à zéro : `weakIdentity` reste celui du client et le bandeau s'affiche dès son retour, sans fin. L'ancien code s'en remettait (une bonne qualité lançait la minuterie de 5 s sans condition). Même effet si l'écoute s'arrête pendant les 5 s de retrait. Correction proposée : que `watchWeakConnection` appelle toujours `onChange` avec l'état de départ (`onChange(isWeakConnection(source.connectionQuality))`, sans risque de clignotement), **ou** que le hook remette `weakIdentity` à `null` à l'arrêt de l'écoute. Test à ajouter : « nouvelle écoute en bonne qualité → `onChange(false)` » (ou test du hook avec deux `Participant` de même identité), avec contre-épreuve.

Mineur :
- `video-connection.test.ts` : relancer la minuterie à chaque « bonne » qualité reçue (au lieu de la garder) ne fait échouer aucun test. Sans effet visible aujourd'hui (LiveKit n'émet que les vrais changements) : simple remarque.
- Changement d'entrée (`video-prejoin.tsx`) : **accepté**. Les deux allumages étaient déjà deux appels séparés ; dans le cas nominal rien ne change, et aucune demande d'autorisation de plus (l'autorisation est demandée une fois à l'arrivée, micro et caméra ensemble, critère 2 de `c5-visio.md`). Seul cas nouveau : micro occupé → la caméra est quand même essayée, la personne entre avec son image et le bandeau `video.error.deviceUnavailable` (« Votre caméra ou votre micro ne répond pas… », tableau 2.4), ce qui est conforme et plus utile. `choice.isMicOn` reste celui demandé même si l'allumage échoue (inchangé).
- Nettoyage : l'écoute et la minuterie de `watchWeakConnection` sont bien arrêtées au départ de la salle (retour de l'effet ; contre-épreuves B et C) ; aucun autre abonnement ni minuterie ajouté.

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA
- (aucun : le test manquant dépend de la correction choisie, voir « Important »)

### Contre-épreuves (toutes annulées, `git diff` vide ensuite)
- A. Lecture de la qualité à l'arrivée retirée de `watchWeakConnection` → 4 tests rouges (« qualité déjà faible à l'arrivée… », « connexion perdue à l'arrivée… », « faible à l'arrivée puis bonne… », « arrêt… »).
- B. `clearTimeout` retiré de l'arrêt → « arrêt : plus d'écoute ni de minuterie en attente » rouge.
- C. `off` retiré de l'arrêt → même test rouge.
- D. Succès sur un appareil qui efface tous les échecs (ancien comportement) → 4 tests rouges de `video-device-failures.test.ts`.
- E. Minuterie relancée à chaque bonne qualité → aucun rouge (voir « Mineur »).

### Non vérifié
- Salle de visio sur ce poste (LiveKit sous Docker Desktop) : les tests de salle existants passent sur la CI Linux ; aucun e2e ne provoque un échec de micro ni une connexion faible.
- **Non vérifié sur appareil** : micro pris par une autre appli, réseau mobile faible, retour de l'autre dans la salle (022-z).

## Revue + QA, seconde passe (17/12/2026)

**Verdict : vert.** Le point important de la première passe est corrigé (commit `7f0d7b2`), le mineur aussi.

- **Correction relue** : `watchWeakConnection` annonce toujours l'état de départ (faible ou non) et, à l'arrêt, remet l'état à « pas faible » (`onChange(false)` si le bandeau était montré, même pendant les 5 s de retrait) ; `useIsWeakConnection` remet en plus `weakIdentity` à `null` au nettoyage de l'effet ; la minuterie de retrait n'est plus relancée à chaque bonne qualité. L'autre qui revient sous le même nom ne retrouve donc plus l'ancien bandeau.
- **Tests relus** (4 nouveaux ou modifiés dans `video-connection.test.ts`) : arrêt pendant le retrait, nouvelle écoute en bonne qualité, départ faible puis retour en bonne qualité avec la même fonction de rappel, bonnes qualités répétées. Ils prouvent ce qu'ils annoncent.
- **Contre-épreuves** (annulées, `git diff` vide) : état de départ annoncé seulement s'il est faible → « nouvelle écoute en bonne qualité » rouge ; arrêt sans remise à zéro → « arrêt pendant les 5 s de retrait » rouge ; minuterie relancée à chaque bonne qualité → « bonnes qualités répétées » rouge.
- **`pnpm check`** : vert, 1 629 tests (racine 71, i18n 145, domain 478, integrations 125, db 216, web 554, jobs 40), build compris. E2E non relancés ici : la CI de la PR #62 s'en charge (non attendue).
- **Non vérifié** : remise à zéro du hook dans une vraie salle (pas de test du hook ; logique couverte en unitaire) ; **non vérifié sur appareil** (022-z).
