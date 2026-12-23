import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { EmailCodeLabels } from "../../../../auth-code/email-code-form";
import type { WhatsAppCodeLabels } from "../../../../auth-code/whatsapp-code-form";
import type { ClientLoginMethod } from "../../../../auth/client-return-path";
import type { LoginError } from "../../../../auth/login-flow";
import { ClientLoginMethods, type ClientLoginSwitchLabels } from "./client-login-methods";

// Actions serveur de C6 : jamais appelées par un rendu statique.
vi.mock("./actions", () => ({
  clientLoginAction: vi.fn(),
  clientLoginDeliveryAction: vi.fn(),
  clientEmailLoginAction: vi.fn(),
}));

// Ticket 027-g (remarque de la revue + QA du 2026-12-23) : l'encadré d'un retour de Google en erreur n'existe qu'une
// fois dans la page, avec le formulaire affiché à l'arrivée, jamais recopié dans le formulaire caché.

/** Textes factices : chaque clé rend son nom. */
const ANY_TEXT = new Proxy({}, { get: (_target, key) => String(key) });
const NOTICE = <div role="alert">Encadré Google</div>;

function render(initialMethod: ClientLoginMethod, withNotice = true) {
  return renderToStaticMarkup(
    <ClientLoginMethods
      initialMethod={initialMethod}
      heading={<h1>Titre</h1>}
      headingNotice={withNotice ? NOTICE : null}
      whatsAppLabels={ANY_TEXT as WhatsAppCodeLabels}
      emailLabels={ANY_TEXT as EmailCodeLabels<LoginError>}
      switchLabels={ANY_TEXT as ClientLoginSwitchLabels}
      initialPhone="+212 "
      methodPaths={{ whatsapp: "/connexion", email: "/connexion?moyen=email" }}
      hiddenFields={{}}
    />,
  );
}

const countOf = (html: string, needle: string) => html.split(needle).length - 1;

describe("C6 : encadré d'erreur de Google (ticket 027-g)", () => {
  it.each(["whatsapp", "email"] as const)(
    "arrivée sur le formulaire %s : un seul encadré, avec le formulaire affiché",
    (initialMethod) => {
      const html = render(initialMethod);
      expect(countOf(html, 'role="alert"')).toBe(1);
      // Le titre commun reste dans les deux formulaires.
      expect(countOf(html, "<h1>Titre</h1>")).toBe(2);
      // L'encadré suit le titre du formulaire affiché (le premier rendu est celui de WhatsApp).
      const titles = [...html.matchAll(/<h1>Titre<\/h1>/g)].map((match) => match.index);
      const shownTitle = initialMethod === "whatsapp" ? titles[0] : titles[1];
      const hiddenTitle = initialMethod === "whatsapp" ? titles[1] : titles[0];
      const notice = html.indexOf('role="alert"');
      expect(notice).toBeGreaterThan(shownTitle ?? Infinity);
      if (initialMethod === "whatsapp") expect(notice).toBeLessThan(hiddenTitle ?? -1);
    },
  );

  it("sans erreur : aucun encadré", () => {
    expect(render("whatsapp", false)).not.toContain('role="alert"');
  });
});
