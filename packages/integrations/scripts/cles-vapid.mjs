// Ticket 024 : tire au hasard la paire de clés des notifications (« clés VAPID ») et l'écrit dans un fichier HORS du
// dépôt. Rien n'est affiché à l'écran. Pas-à-pas du porteur : docs/deploiement.md, « Notifications au professionnel ».
// Usage : pnpm --filter @rdv/integrations vapid:keys <dossier existant hors du dépôt>
import { generateKeyPairSync } from "node:crypto";
import { existsSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const folder = process.argv[2];
if (!folder || !existsSync(folder)) {
  throw new Error("Usage : pnpm --filter @rdv/integrations vapid:keys <dossier existant hors du dépôt>");
}
const repositoryRoot = realpathSync.native(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.."),
);
// `.native` : chemin réel avec sa casse (sous Windows, « c:/dev/… » désigne le même dossier que « C:/DEV/… »).
const target = realpathSync.native(folder);
if (target === repositoryRoot || target.startsWith(repositoryRoot + path.sep)) {
  throw new Error("Choisissez un dossier HORS du dépôt : les clés ne doivent jamais y être écrites.");
}
const file = path.join(target, "cles-notifications.txt");
if (existsSync(file)) {
  throw new Error(`${file} existe déjà : supprimez-le d'abord pour tirer de nouvelles clés.`);
}

const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
// Clé publique : point non compressé de 65 octets (fin du format SPKI) ; clé privée : scalaire « d » de 32 octets.
const publicRaw = publicKey.export({ format: "der", type: "spki" }).subarray(-65).toString("base64url");
const privateRaw = String(privateKey.export({ format: "jwk" }).d);

writeFileSync(file, `VAPID_PUBLIC_KEY=${publicRaw}\nVAPID_PRIVATE_KEY=${privateRaw}\n`, { mode: 0o600 });
console.log(`Clés écrites dans ${file} : à coller chez Render, puis supprimer ce fichier.`);
