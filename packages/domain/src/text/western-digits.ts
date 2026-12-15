/** Chiffres arabes orientaux (٠ à ٩) et persans (۰ à ۹) : un clavier arabe peut les taper. */
const EASTERN_DIGIT_OFFSETS = [0x0660, 0x06f0];

/** Remplace les chiffres arabes orientaux et persans par des chiffres occidentaux ; le reste est gardé. */
export function toWesternDigits(text: string): string {
  return [...text]
    .map((character) => {
      const codePoint = character.codePointAt(0) ?? 0;
      for (const offset of EASTERN_DIGIT_OFFSETS) {
        if (codePoint >= offset && codePoint <= offset + 9) return String(codePoint - offset);
      }
      return character;
    })
    .join("");
}
