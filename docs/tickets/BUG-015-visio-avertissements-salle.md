# BUG-015 — Salle de visio : un avertissement disparaît trop tôt ou n'apparaît pas à l'arrivée

- **Statut** : en revue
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

## Tests
- Unitaires : échec du micro puis caméra coupée avec succès → bandeau toujours présent ; échec du micro puis micro rallumé → bandeau retiré. Qualité « faible » au montage → bandeau présent.

## Comment tester
- `pnpm --filter @rdv/web test video-device-failures video-connection` (logique de la salle, sans navigateur) ; au 022-z, sur l'appareil de test : micro pris par une autre appli, puis couper la caméra.

## Fichiers modifiés
Voir « Correction », ci-dessus.

## Revue + QA (JJ/MM/AAAA)
