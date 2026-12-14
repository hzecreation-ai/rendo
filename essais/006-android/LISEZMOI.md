# Essai 006 : appli Android d'essai (jetable)

Ticket : `docs/tickets/006-essai-notifications-visio-android.md`. **Tout ce dossier est jetable** : il sert à lever deux doutes (notification reçue par une appli Trusted Web Activity, caméra et micro dans cette appli) avant les tickets 024 et 025. Pas-à-pas du porteur : `docs/deploiement.md`, partie « Essai 006 ».

## Contenu
| Fichier | Rôle |
|---|---|
| `Dockerfile` | Atelier de fabrication : JDK 17, Node 24.24.0, outils Android, build-tools 36.1.0, Android 36, Bubblewrap 1.28.1 (versions et sources en tête du fichier) |
| `fabriquer.sh` | Lancé **dans** le conteneur : clé d'essai jetable, icône, projet Android, appli signée, empreinte du certificat |
| `twa-manifest.json` | Description de l'appli pour Bubblewrap ; l'adresse de la recette y est ajoutée au moment de la fabrication (elle n'est pas écrite dans le dépôt) |
| `icone.mjs` | Dessine l'icône 512 × 512 (aucune image dans le dépôt) |
| `cles-vapid.mjs` | Tire les clés VAPID d'essai dans un fichier hors du dépôt, sans les afficher |

Côté site (même branche) : page cachée `/essai-006`, service worker `/essai-006/sw.js` (portée `/essai-006/`), `POST /api/essai-006/push`, `/.well-known/assetlinks.json`. Code dans `apps/web/src/essai-006/` et `apps/web/src/app/essai-006/`. Tout est inactif sans les variables `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` et `ESSAI_ANDROID_SHA256`.

## Fabriquer l'appli (agent, Docker Desktop démarré)
Depuis la racine du dépôt, dans Git Bash. `SORTIE` est un dossier **hors du dépôt** (par exemple le dossier voisin `rdv-pro-essai-006`) ; il reçoit la clé d'essai, son mot de passe, l'appli et l'empreinte.

```bash
docker build -t rendo-essai-006:1 essais/006-android
mkdir -p ../rdv-pro-essai-006
MSYS_NO_PATHCONV=1 docker run --rm \
  -v "$(cd essais/006-android && pwd -W):/essai:ro" \
  -v "$(cd ../rdv-pro-essai-006 && pwd -W):/sortie" \
  rendo-essai-006:1 bash /essai/fabriquer.sh <adresse-de-la-recette-sans-https>
node essais/006-android/cles-vapid.mjs ../rdv-pro-essai-006
```

Durées constatées le 2026-12-14 (ordre de grandeur, non chronométré) : image quelques minutes (une fois), fabrication 1 à 2 minutes (Gradle et ses dépendances retéléchargés à chaque fois). Une seconde fabrication réutilise la clé déjà créée (même empreinte : pas besoin de désinstaller l'appli).

Résultat dans `SORTIE` : `rendo-essai-006.apk` (appli signée), `empreinte-sha256.txt` (publique), `essai-006.keystore` et `mot-de-passe-cle-essai.txt` (clé jetable), `cles-vapid.txt` (secret d'essai). **Rien de tout cela ne va dans le dépôt** ; le dossier est supprimé à la fin de l'essai.

## Contrôles faits le 2026-12-14
- `apksigner verify --print-certs` : appli signée, certificat « Rendo essai 006 (cle jetable) ».
- `aapt2 dump badging` : `ma.rendo.essai`, version 0.0.6, `targetSdkVersion` 36, permission `POST_NOTIFICATIONS`, service `DelegationService` (délégation des notifications), `NotificationPermissionRequestActivity`, lien déclaré vers `https://<adresse-de-la-recette>`.
- Site local avec les variables d'essai : `assetlinks.json` correct ; un abonnement réel créé par Chrome (Windows) chez Google (FCM) a reçu la notification (réponse **201** de FCM : signature VAPID acceptée) ; adresse d'envoi hors liste refusée (400).
