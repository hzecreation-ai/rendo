import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { WhatsAppCodeLabels } from "../../../../../auth-code/whatsapp-code-form";
import type { ProLoginMethod } from "../../../../../auth/pro-return-path";
import type { LoginLabels } from "./login-form";
import { ProLoginMethods, type ProLoginSwitchLabels } from "./pro-login-methods";

// Actions serveur de P1 : jamais appelées par un rendu statique.
vi.mock("./actions", () => ({
  loginAction: vi.fn(),
  proWhatsAppLoginAction: vi.fn(),
  proLoginDeliveryAction: vi.fn(),
}));

// BUG-029 : l'encadré d'un retour de Google en erreur n'existe qu'une fois dans P1, avec le formulaire affiché à
// l'arrivée, au-dessus de « Continuer avec Google » ; jamais recopié dans le formulaire caché (même règle que C6,
// `client-login-methods.test.tsx`). Le bouton Google et « ou » restent dans les deux formulaires.

/** Textes factices : chaque clé rend son nom. */
const ANY_TEXT = new Proxy({}, { get: (_target, key) => String(key) });
const NOTICE = <div role="alert">Encadré Google</div>;
const GOOGLE = <button type="submit">Continuer avec Google</button>;
const WHATSAPP_HEADING = "<h1>Titre WhatsApp</h1>";

function render(initialMethod: ProLoginMethod, withNotice = true) {
  return renderToStaticMarkup(
    <ProLoginMethods
      initialMethod={initialMethod}
      heading={<h1>Titre WhatsApp</h1>}
      emailLabels={{ ...(ANY_TEXT as LoginLabels), errors: ANY_TEXT as LoginLabels["errors"] }}
      whatsAppLabels={ANY_TEXT as WhatsAppCodeLabels}
      switchLabels={ANY_TEXT as ProLoginSwitchLabels}
      methodPaths={{ email: "/pro/connexion", whatsapp: "/pro/connexion?moyen=whatsapp" }}
      returnPath={null}
      lead={GOOGLE}
      leadNotice={withNotice ? NOTICE : null}
    />,
  );
}

const countOf = (html: string, needle: string) => html.split(needle).length - 1;

describe("P1 : encadré d'erreur de Google (BUG-029)", () => {
  it.each(["email", "whatsapp"] as const)(
    "arrivée sur le formulaire %s : un seul encadré, dans ce formulaire, au-dessus du bouton Google",
    (initialMethod) => {
      const html = render(initialMethod);
      expect(countOf(html, 'role="alert"')).toBe(1);
      expect(countOf(html, "Continuer avec Google")).toBe(2);
      // Le formulaire e-mail est rendu le premier, puis celui de WhatsApp (repéré par son titre).
      const whatsAppStart = html.indexOf(WHATSAPP_HEADING);
      const notice = html.indexOf('role="alert"');
      if (initialMethod === "email") expect(notice).toBeLessThan(whatsAppStart);
      else expect(notice).toBeGreaterThan(whatsAppStart);
      // Au-dessus du bouton Google du même formulaire.
      const googleButtons = [...html.matchAll(/Continuer avec Google/g)].map((match) => match.index);
      const sameFormButton = initialMethod === "email" ? googleButtons[0] : googleButtons[1];
      expect(notice).toBeLessThan(sameFormButton ?? -1);
      if (initialMethod === "whatsapp") expect(notice).toBeGreaterThan(googleButtons[0] ?? Infinity);
    },
  );

  it("sans erreur : aucun encadré, le bouton Google reste dans les deux formulaires", () => {
    const html = render("email", false);
    expect(html).not.toContain('role="alert"');
    expect(countOf(html, "Continuer avec Google")).toBe(2);
  });
});
