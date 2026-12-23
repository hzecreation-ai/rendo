import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { isolateName } from "./isolated-name";

// Maquette C6, partie 12.3 : « Google » isolé dans les textes arabes, sans changer le texte lui-même.

describe("isolateName", () => {
  it("isole « Google » au milieu d'une phrase arabe", () => {
    const html = renderToStaticMarkup(<>{isolateName("المتابعة باستخدام Google")}</>);
    expect(html).toBe('المتابعة باستخدام <bdi dir="ltr">Google</bdi>');
  });

  it("isole chaque occurrence et garde le reste du texte", () => {
    const html = renderToStaticMarkup(<>{isolateName("Google, puis Google.")}</>);
    expect(html).toBe('<bdi dir="ltr">Google</bdi>, puis <bdi dir="ltr">Google</bdi>.');
  });

  it("rend un texte sans le nom tel quel", () => {
    expect(isolateName("Recevoir un code")).toBe("Recevoir un code");
  });
});
