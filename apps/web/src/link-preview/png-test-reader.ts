import { inflateSync } from "node:zlib";

/**
 * Lecture d'un PNG pour les tests de l'image d'aperçu (ticket 017, CA6) : taille et couleur d'un pixel, sans
 * bibliothèque. Seulement ce que produit le moteur d'image : 8 bits par canal, sans entrelacement, en couleurs
 * vraies (RVB ou RVBA) ou en gris.
 */
export interface DecodedPng {
  width: number;
  height: number;
  /** Couleur d'un pixel en `#rrggbb` (transparence ignorée). */
  colorAt(x: number, y: number): string;
}

const CHANNELS: Readonly<Record<number, number>> = { 0: 1, 2: 3, 4: 2, 6: 4 };

function paeth(left: number, up: number, upLeft: number): number {
  const estimate = left + up - upLeft;
  const toLeft = Math.abs(estimate - left);
  const toUp = Math.abs(estimate - up);
  const toUpLeft = Math.abs(estimate - upLeft);
  if (toLeft <= toUp && toLeft <= toUpLeft) return left;
  return toUp <= toUpLeft ? up : upLeft;
}

export function decodePng(png: Uint8Array): DecodedPng {
  const file = Buffer.from(png);
  if (file.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") throw new Error("pas un PNG");
  let offset = 8;
  let width = 0;
  let height = 0;
  let channels = 0;
  const compressed: Buffer[] = [];
  while (offset < file.length) {
    const length = file.readUInt32BE(offset);
    const type = file.toString("ascii", offset + 4, offset + 8);
    const data = file.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      const [bitDepth, colorType, , , interlace] = [data[8], data[9], data[10], data[11], data[12]];
      channels = CHANNELS[colorType!] ?? 0;
      if (bitDepth !== 8 || channels === 0 || interlace !== 0) throw new Error("PNG non pris en charge");
    } else if (type === "IDAT") {
      compressed.push(data);
    } else if (type === "IEND") {
      break;
    }
    offset += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(compressed));
  const stride = width * channels;
  const pixels = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x += 1) {
      const value = raw[y * (stride + 1) + 1 + x]!;
      const left = x >= channels ? pixels[y * stride + x - channels]! : 0;
      const up = y > 0 ? pixels[(y - 1) * stride + x]! : 0;
      const upLeft = x >= channels && y > 0 ? pixels[(y - 1) * stride + x - channels]! : 0;
      const predictor = [0, left, up, (left + up) >> 1, paeth(left, up, upLeft)][filter!] ?? 0;
      pixels[y * stride + x] = (value + predictor) & 0xff;
    }
  }
  return {
    width,
    height,
    colorAt(x, y) {
      const start = y * stride + x * channels;
      const rgb =
        channels >= 3 ? [0, 1, 2].map((index) => pixels[start + index]!) : Array(3).fill(pixels[start]!);
      return `#${rgb.map((component) => component.toString(16).padStart(2, "0")).join("")}`;
    },
  };
}
