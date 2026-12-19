# Appli Android de Rendo (ticket 025)

L'appli Android est **le site lui-même**, présenté comme une appli (Trusted Web Activity, générée par Bubblewrap 1.28.1 ; ADR 001 et 009). Elle ouvre `https://<adresse du site>/pro` sans barre d'adresse, une fois le lien vérifié par `/.well-known/assetlinks.json` (servi par `apps/web`, réglage `ANDROID_CERT_SHA256`).

Le projet Android (Gradle) n'est **pas** versionné : Bubblewrap le génère à chaque fabrication à partir de `twa-manifest.json`. Pas-à-pas du porteur (clé, secrets, lancement, installation) : `docs/deploiement.md`, partie « Appli Android ».

## Contenu
| Fichier | Rôle |
|---|---|
| `twa-manifest.json` | Description de l'appli pour Bubblewrap : identifiant `ma.rendo.app` (définitif après la première publication), nom « Rendo », départ `/pro`, crème `#F6F1E9` partout, notifications déléguées à l'appli, icônes du site (ticket 023). L'adresse du site (`host`) et la version sont mises au moment de la fabrication. |
| `Dockerfile` | Atelier de fabrication : JDK Temurin 17.0.21.1 (figé par empreinte), Node 24.24.0, outils Android 17093898, build-tools 36.1.0, Android 36, Bubblewrap 1.28.1. Rien d'autre à installer que Docker. |
| `fabriquer.sh` | Lancé **dans** le conteneur : vérifie les réglages, sert les icônes, génère le projet, **remplace l'écran de démarrage**, construit et signe l'appli (`.apk` et `.aab`), écrit l'empreinte du certificat. |
| `splash/` | Écran de démarrage (symbole et nom « Rendo » dessous, maquette `site-installable.md`, partie 2.3) : `splash.svg` et un PNG par densité. Refaits par `node scripts/build-icons.mjs` depuis `apps/web` (vérifiés par `apps/web/src/app-icons.test.ts`). |

## Fabriquer une appli d'essai sur le poste (agent)
Docker Desktop démarré ; Git Bash, depuis la racine du dépôt. **Clé jetable**, créée hors du dépôt, jamais la clé du porteur.

```bash
docker build -t rendo-android:local apps/android
CLE=<dossier hors du dépôt>; mkdir -p "$CLE/cle" "$CLE/sortie"
# Clé jetable (mot de passe tiré au hasard, gardé dans un fichier hors du dépôt)
head -c 32 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24 > "$CLE/mdp.txt"
export ANDROID_KEYSTORE_PASSWORD="$(cat "$CLE/mdp.txt")"
MSYS_NO_PATHCONV=1 docker run --rm -v "$(cd "$CLE/cle" && pwd -W):/cle" -e PW="$ANDROID_KEYSTORE_PASSWORD" rendo-android:local \
  keytool -genkeypair -keystore /cle/rendo.keystore -storetype PKCS12 -alias rendo -keyalg RSA -keysize 2048 \
  -validity 30 -dname "CN=Rendo essai (cle jetable)" -storepass:env PW
# Fabrication (adresse du site sans https://)
MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W):/depot:ro" -v "$(cd "$CLE/cle" && pwd -W):/cle:ro" \
  -v "$(cd "$CLE/sortie" && pwd -W):/sortie" -e ANDROID_SITE_HOST=<adresse> -e ANDROID_KEYSTORE_PASSWORD \
  rendo-android:local bash /depot/apps/android/fabriquer.sh
```

Résultat dans `$CLE/sortie` : `rendo-<version>.apk`, `rendo-<version>.aab`, `empreinte-sha256.txt`. Effacer `$CLE` à la fin. Durées constatées le 2026-12-19 : atelier 1 min 30 (une fois), fabrication 1 min 15 (Gradle retéléchargé à chaque fois).

Sans l'empreinte de la clé jetable dans `ANDROID_CERT_SHA256` du site visé, l'appli s'ouvre **avec** une barre d'adresse (lien non vérifié) : c'est normal pour un essai. Sur un émulateur, Chrome peut ignorer la vérification pour une adresse (`chrome://flags` > « Enable command line on non-rooted devices », puis `adb shell "echo '_ --disable-digital-asset-link-verification-for-url=\"https://<adresse>\"' > /data/local/tmp/chrome-command-line"`, puis relancer Chrome) : jamais sur le téléphone du porteur.

## Points connus (Bubblewrap 1.28.1, constatés le 2026-12-19)
- `enableSiteSettingsShortcut` doit rester à `true` : à `false`, l'appli fabriquée **plante au démarrage** (« Component class … does not exist »). Il ajoute un raccourci « paramètres du site » (appui long sur l'icône) et le bouton « Gérer l'espace » des réglages de l'appli, qui ouvrent les réglages de Chrome pour le site (utile pour la caméra et le micro).
- Le projet généré dessine l'icône adaptative avec l'icône masquable posée sur un fond blanc, avec une marge de 8,5 dp : invisible une fois l'icône découpée par le téléphone.
- Sur Android 16 (émulateur), aucun écran d'Android (icône seule) n'apparaît avant le nôtre : l'appli démarre avec un thème transparent. Sur d'autres téléphones, s'il apparaît, le symbole de notre écran est à la même place et à la même taille (calcul dans `apps/web/scripts/build-icons.mjs`, `SPLASH`).
- Pendant l'écran de démarrage, l'heure et la batterie s'affichent en blanc sur le crème (peu lisibles) ; elles repassent en foncé dès que la page s'affiche. Corriger demanderait de modifier le code Java généré : non fait.
