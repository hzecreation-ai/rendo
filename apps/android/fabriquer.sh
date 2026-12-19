#!/usr/bin/env bash
# Fabrique l'appli Android de Rendo (ticket 025), DANS le conteneur décrit par le Dockerfile voisin.
# Lancé par le workflow `release.yml` et, pour un essai, sur le poste (apps/android/LISEZMOI.md).
#
# Dossiers montés dans le conteneur :
#   /depot  : le dépôt, en lecture seule (projet de l'appli, icônes du site, image de démarrage) ;
#   /cle    : le dossier de la clé de signature, en lecture seule (fichier `rendo.keystore`, alias `rendo`) ;
#   /sortie : un dossier HORS du dépôt, qui reçoit l'appli (.apk et .aab) et l'empreinte du certificat.
# Variables d'environnement :
#   ANDROID_SITE_HOST            adresse du site, sans https:// (ex. rendo.ma) : obligatoire, jamais écrite dans le dépôt ;
#   APP_VERSION                  version MAJEUR.MINEUR.CORRECTIF (vide : celle de twa-manifest.json) ;
#   ANDROID_KEYSTORE_PASSWORD    mot de passe de la clé (jamais affiché, jamais écrit dans un fichier).
# Le mot de passe passe à Bubblewrap par ses variables BUBBLEWRAP_KEYSTORE_PASSWORD et BUBBLEWRAP_KEY_PASSWORD
# (aucune question posée). Une clé PKCS12 (celle de `keytool` par défaut) a le même mot de passe pour les deux.
set -euo pipefail

SRC=/depot/apps/android
ICONS=/depot/apps/web/public/icons
KEYSTORE=/cle/rendo.keystore
KEY_ALIAS=rendo
OUT=/sortie
WORK=/travail

fail() {
  echo "Erreur : $1" >&2
  exit 1
}

# 1. Réglages vérifiés avant toute fabrication.
HOST="${ANDROID_SITE_HOST:-}"
[[ "$HOST" =~ ^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$ ]] \
  || fail "ANDROID_SITE_HOST doit être l'adresse du site sans https:// ni / (ex. rendo.ma)."
[ -f "$KEYSTORE" ] || fail "clé de signature absente ($KEYSTORE)."
[ -n "${ANDROID_KEYSTORE_PASSWORD:-}" ] || fail "mot de passe de la clé absent (ANDROID_KEYSTORE_PASSWORD)."

VERSION="${APP_VERSION:-}"
if [ -z "$VERSION" ]; then
  VERSION="$(node -p 'require("/depot/apps/android/twa-manifest.json").appVersion')"
fi
[[ "$VERSION" =~ ^([0-9]+)\.([0-9]+)\.([0-9]+)$ ]] || fail "version invalide : $VERSION (attendu MAJEUR.MINEUR.CORRECTIF)."
MAJOR="${BASH_REMATCH[1]}"
MINOR="${BASH_REMATCH[2]}"
PATCH="${BASH_REMATCH[3]}"
# Numéro de version pour Android et le Play Store (toujours croissant) : MAJEUR × 10 000 + MINEUR × 100 + CORRECTIF.
((10#$MINOR < 100 && 10#$PATCH < 100 && 10#$MAJOR < 2000)) || fail "version hors limites : $VERSION (mineur et correctif < 100)."
VERSION_CODE=$((10#$MAJOR * 10000 + 10#$MINOR * 100 + 10#$PATCH))
((VERSION_CODE > 0)) || fail "la version 0.0.0 n'est pas acceptée par Android."

export BUBBLEWRAP_KEYSTORE_PASSWORD="$ANDROID_KEYSTORE_PASSWORD"
export BUBBLEWRAP_KEY_PASSWORD="$ANDROID_KEYSTORE_PASSWORD"
keytool -list -keystore "$KEYSTORE" -alias "$KEY_ALIAS" -storepass:env BUBBLEWRAP_KEYSTORE_PASSWORD > /dev/null 2>&1 \
  || fail "clé illisible : mauvais mot de passe, ou pas d'alias « $KEY_ALIAS » dans la clé."

# 2. Icônes du site (ticket 023), servies le temps de la fabrication par un petit serveur local : Bubblewrap ne les
#    lit que par une adresse.
mkdir -p "$WORK"
node -e '
  const http = require("node:http");
  const fs = require("node:fs");
  const path = require("node:path");
  const dir = process.argv[1];
  http.createServer((req, res) => {
    const file = path.join(dir, path.basename(req.url));
    if (!fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": "image/png" });
    res.end(fs.readFileSync(file));
  }).listen(8099, "127.0.0.1");
' "$ICONS" &
ICON_SERVER_PID=$!
trap 'kill "$ICON_SERVER_PID" 2> /dev/null || true' EXIT
sleep 1

# 3. Description de l'appli avec l'adresse du site et la version (ni l'une ni l'autre n'est figée dans le dépôt).
HOST="$HOST" VERSION="$VERSION" VERSION_CODE="$VERSION_CODE" node -e '
  const fs = require("node:fs");
  const manifest = JSON.parse(fs.readFileSync("/depot/apps/android/twa-manifest.json", "utf8"));
  manifest.host = process.env.HOST;
  manifest.appVersion = process.env.VERSION;
  manifest.appVersionCode = Number(process.env.VERSION_CODE);
  fs.writeFileSync("/travail/twa-manifest.json", JSON.stringify(manifest, null, 2));
'

# 4. Projet Android généré par Bubblewrap à partir de cette description.
cd "$WORK"
bubblewrap update --skipVersionUpgrade

# 5. Écran de démarrage : Bubblewrap le tire de l'icône ; on met à sa place le symbole avec « Rendo » dessous
#    (maquette site-installable.md, partie 2.3 ; décision 52), une image par densité d'écran. Fait ici, à chaque
#    fabrication : une nouvelle génération du projet ne peut donc pas le perdre.
for density in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
  target="app/src/main/res/drawable-$density/splash.png"
  [ -f "$target" ] || fail "image de démarrage de Bubblewrap introuvable ($target) : son modèle de projet a changé."
  cp "$SRC/splash/drawable-$density/splash.png" "$target"
done
echo "Écran de démarrage remplacé (symbole et nom « Rendo »)."

# 6. Appli construite et signée : .apk (installation directe sur un téléphone) et .aab (Play Store, ticket 026).
bubblewrap build
cp app-release-signed.apk "$OUT/rendo-$VERSION.apk"
cp app-release-bundle.aab "$OUT/rendo-$VERSION.aab"

# 7. Empreinte SHA-256 du certificat : publique (pas un secret), à saisir chez l'hébergeur (ANDROID_CERT_SHA256).
keytool -list -v -keystore "$KEYSTORE" -alias "$KEY_ALIAS" -storepass:env BUBBLEWRAP_KEYSTORE_PASSWORD \
  | sed -n 's/^[[:space:]]*SHA256: //p' > "$OUT/empreinte-sha256.txt"
echo "Appli : rendo-$VERSION.apk et rendo-$VERSION.aab (version $VERSION, numéro $VERSION_CODE, adresse $HOST)."
echo "Empreinte du certificat (ANDROID_CERT_SHA256) : $(cat "$OUT/empreinte-sha256.txt")"
