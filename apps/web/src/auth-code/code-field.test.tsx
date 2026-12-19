import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CODE_INPUT_CLASS_NAME, CodeField } from "./code-field";

// BUG-020 : champ du code commun à P1 et C6. Les réglages du clavier et du sens d'écriture sont fixés par le
// composant ; `enterKeyHint` et `maxLength` ne viennent que de l'appelant (C6 les passe, P1 non).

function render(extra: { enterKeyHint?: "go"; maxLength?: number } = {}): string {
  return renderToStaticMarkup(<CodeField id="code" name="code" label="Code à 6 chiffres" {...extra} />);
}

describe("CodeField", () => {
  it("clavier numérique, code proposé par le téléphone, de gauche à droite, sans correcteur", () => {
    const html = render();
    expect(html).toContain('inputMode="numeric"');
    expect(html).toContain('autoComplete="one-time-code"');
    expect(html).toContain('autoCapitalize="off"');
    expect(html).toContain('spellCheck="false"');
    expect(html).toContain('dir="ltr"');
  });

  it("taille bornée par la largeur de l'écran (BUG-020), espacement de la maquette relatif à cette taille", () => {
    expect(CODE_INPUT_CLASS_NAME).toContain("text-[min(1.5em,8.5vw)]");
    expect(CODE_INPUT_CLASS_NAME).toContain("tracking-[0.3em]");
    expect(render()).toContain(CODE_INPUT_CLASS_NAME);
  });

  it("sans enterKeyHint ni maxLength quand l'appelant n'en donne pas (P1)", () => {
    const html = render();
    expect(html).not.toContain("enterKeyHint");
    expect(html).not.toContain("maxLength");
  });

  it("garde enterKeyHint et maxLength passés par l'appelant (C6)", () => {
    const html = render({ enterKeyHint: "go", maxLength: 6 });
    expect(html).toContain('enterKeyHint="go"');
    expect(html).toContain('maxLength="6"');
  });
});
