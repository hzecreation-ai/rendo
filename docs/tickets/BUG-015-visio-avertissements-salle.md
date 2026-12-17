# BUG-015 — Salle de visio : un avertissement disparaît trop tôt ou n'apparaît pas à l'arrivée

- **Statut** : à corriger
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

## Tests
- Unitaires : échec du micro puis caméra coupée avec succès → bandeau toujours présent ; échec du micro puis micro rallumé → bandeau retiré. Qualité « faible » au montage → bandeau présent.

## Comment tester
- Tests unitaires de `video-room` ; au 022-z, sur l'appareil de test : micro pris par une autre appli, puis couper la caméra.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
