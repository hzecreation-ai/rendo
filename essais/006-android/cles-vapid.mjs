// ESSAI JETABLE du ticket 006 : tire au hasard une paire de clés VAPID (notifications Web Push) et l'écrit
// dans un fichier HORS du dépôt. Rien n'est affiché à l'écran.
// Usage : node cles-vapid.mjs <dossier-hors-du-depot>
import { generateKeyPairSync } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";

const folder = process.argv[2];
if (!folder || !existsSync(folder))
  throw new Error("Usage : node cles-vapid.mjs <dossier existant hors du dépôt>");
const file = path.join(folder, "cles-vapid.txt");
if (existsSync(file))
  throw new Error(`${file} existe déjà : supprimez-le d'abord pour tirer de nouvelles clés.`);

const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
// Clé publique : point non compressé de 65 octets (fin du format SPKI) ; clé privée : scalaire « d » de 32 octets.
const publicRaw = publicKey.export({ format: "der", type: "spki" }).subarray(-65).toString("base64url");
const privateRaw = String(privateKey.export({ format: "jwk" }).d);

writeFileSync(file, `VAPID_PUBLIC_KEY=${publicRaw}\nVAPID_PRIVATE_KEY=${privateRaw}\n`, { mode: 0o600 });
console.log(`Clés écrites dans ${file} (à coller chez Render, puis à supprimer après l'essai).`);
