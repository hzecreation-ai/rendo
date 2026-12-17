import { describe, expect, it } from "vitest";
import { LOCALES } from "../locales";
import { MESSAGES } from "./index";

// Ticket 043, CA4 : les exemples de rappel de la page de présentation reprennent, caractère pour caractère, les
// boutons du vrai rappel WhatsApp (`whatsapp.button.*`, ticket 021-c, S-042). Si l'un change (par exemple le repli
// « تأكيد الموعد » après la relecture native), ce test oblige à changer l'autre en même temps.
describe("page de présentation : boutons des exemples = boutons du rappel WhatsApp", () => {
  it.each(LOCALES)("%s : boutons affichés des deux exemples", (locale) => {
    const { landing, whatsapp } = MESSAGES[locale];
    expect(landing.example.confirm).toBe(whatsapp.button.confirm);
    expect(landing.example.cancel).toBe(whatsapp.button.cancel);
    expect(landing.section.clients.exampleJoin).toBe(whatsapp.button.joinVideo);
  });

  it("arabe : les textes lus par le lecteur d'écran citent les boutons du rappel, entre guillemets « »", () => {
    const { landing, whatsapp } = MESSAGES.ar;
    const quoted = (text: string) => `«${text}»`;
    expect(landing.example.alt).toContain(quoted(whatsapp.button.confirm));
    expect(landing.example.alt).toContain(quoted(whatsapp.button.cancel));
    expect(landing.section.clients.exampleAlt).toContain(quoted(whatsapp.button.confirm));
    expect(landing.section.clients.exampleAlt).toContain(quoted(whatsapp.button.cancel));
    expect(landing.section.clients.exampleAlt).toContain(quoted(whatsapp.button.joinVideo));
  });

  it("arabe : « أُلغي » garde sa damma (sans elle, le mot peut se lire comme un ordre)", () => {
    expect(MESSAGES.ar.landing.example.cancel.startsWith("أُلغي")).toBe(true);
  });
});
