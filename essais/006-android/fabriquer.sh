#!/usr/bin/env bash
# ESSAI JETABLE du ticket 006 : fabrique l'appli Android d'essai, DANS le conteneur décrit par le Dockerfile voisin.
# Usage (dans le conteneur) : bash /essai/fabriquer.sh <adresse-de-la-recette, sans https://>
#   /essai  : ce dossier du dépôt, en lecture seule ;
#   /sortie : un dossier HORS du dépôt, qui reçoit la clé d'essai, son mot de passe, l'appli et l'empreinte.
# La clé d'essai est jetable : jamais la clé de publication du porteur, jamais versionnée.
set -euo pipefail

if [ -z "${1:-}" ]; then
  echo "Indiquer l'adresse de la recette, sans https:// (ex. mon-site.onrender.com)." >&2
  exit 1
fi
HOST="$1"
SRC=/essai
OUT=/sortie
KEYSTORE="$OUT/essai-006.keystore"
PASSWORD_FILE="$OUT/mot-de-passe-cle-essai.txt"

# 1. Clé d'essai : créée au premier passage, réutilisée ensuite (même empreinte, pas de réinstallation forcée).
if [ ! -f "$KEYSTORE" ]; then
  head -c 32 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24 > "$PASSWORD_FILE"
  chmod 600 "$PASSWORD_FILE"
  keytool -genkeypair -keystore "$KEYSTORE" -storetype PKCS12 -alias essai -keyalg RSA -keysize 2048 \
    -validity 365 -dname "CN=Rendo essai 006 (cle jetable)" \
    -storepass "$(cat "$PASSWORD_FILE")" -keypass "$(cat "$PASSWORD_FILE")" > /dev/null 2>&1
  echo "Clé d'essai créée."
fi
export BUBBLEWRAP_KEYSTORE_PASSWORD
BUBBLEWRAP_KEYSTORE_PASSWORD="$(cat "$PASSWORD_FILE")"
export BUBBLEWRAP_KEY_PASSWORD="$BUBBLEWRAP_KEYSTORE_PASSWORD"

# 2. Icône, servie le temps de la fabrication par un petit serveur local (Bubblewrap la télécharge par une adresse).
node "$SRC/icone.mjs" /travail/icone.png
node -e '
  const http = require("node:http");
  const fs = require("node:fs");
  http.createServer((_, res) => { res.writeHead(200, { "Content-Type": "image/png" }); res.end(fs.readFileSync("/travail/icone.png")); })
    .listen(8099, "127.0.0.1");
' &
ICON_SERVER_PID=$!
trap 'kill "$ICON_SERVER_PID" 2> /dev/null || true' EXIT
sleep 1

# 3. Manifeste de l'appli avec l'adresse de la recette (l'adresse n'est pas écrite dans le dépôt).
HOST="$HOST" node -e '
  const fs = require("node:fs");
  const manifest = JSON.parse(fs.readFileSync("/essai/twa-manifest.json", "utf8"));
  manifest.host = process.env.HOST;
  fs.writeFileSync("/travail/twa-manifest.json", JSON.stringify(manifest, null, 2));
'

# 4. Projet Android généré puis construit et signé (aucune question posée : mots de passe par variables).
cd /travail
bubblewrap update --skipVersionUpgrade
bubblewrap build
cp app-release-signed.apk "$OUT/rendo-essai-006.apk"

# 5. Empreinte SHA-256 du certificat (publique, pas secrète) : à saisir chez Render (ESSAI_ANDROID_SHA256).
keytool -list -v -keystore "$KEYSTORE" -alias essai -storepass "$BUBBLEWRAP_KEYSTORE_PASSWORD" \
  | sed -n 's/^[[:space:]]*SHA256: //p' > "$OUT/empreinte-sha256.txt"
echo "Appli : rendo-essai-006.apk ; empreinte du certificat : $(cat "$OUT/empreinte-sha256.txt")"
