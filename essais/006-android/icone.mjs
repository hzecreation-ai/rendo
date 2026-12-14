// ESSAI JETABLE du ticket 006 : dessine l'icône de l'appli d'essai (PNG 512 × 512 : disque clair sur fond
// terre cuite, avec un « E » d'essai), sans bibliothèque. Usage : node icone.mjs <fichier.png>
import { writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";

const SIZE = 512;
const BACKGROUND = [0xa8, 0x4a, 0x2a];
const DISK = [0xfa, 0xf3, 0xea];

/** Vrai si le pixel (x, y) fait partie de la lettre « E » centrée. */
function isLetter(x, y) {
  const left = 196;
  const top = 166;
  const width = 130;
  const height = 180;
  const stroke = 34;
  if (x < left || x >= left + width || y < top || y >= top + height) return false;
  if (x < left + stroke) return true;
  const middle = top + (height - stroke) / 2;
  return (
    y < top + stroke ||
    y >= top + height - stroke ||
    (y >= middle && y < middle + stroke && x < left + width - 16)
  );
}

const raw = Buffer.alloc((SIZE * 4 + 1) * SIZE);
for (let y = 0; y < SIZE; y += 1) {
  const row = y * (SIZE * 4 + 1);
  raw[row] = 0; // filtre PNG « aucun »
  for (let x = 0; x < SIZE; x += 1) {
    const isInDisk = (x - SIZE / 2) ** 2 + (y - SIZE / 2) ** 2 < (SIZE * 0.36) ** 2;
    const color = isLetter(x, y) ? BACKGROUND : isInDisk ? DISK : BACKGROUND;
    raw.set([...color, 0xff], row + 1 + x * 4);
  }
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
}

const header = Buffer.alloc(13);
header.writeUInt32BE(SIZE, 0);
header.writeUInt32BE(SIZE, 4);
header.set([8, 6, 0, 0, 0], 8); // 8 bits par canal, RVBA, compression et filtres standard, sans entrelacement

const output = process.argv[2];
if (!output) throw new Error("Usage : node icone.mjs <fichier.png>");
writeFileSync(
  output,
  Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]),
);
