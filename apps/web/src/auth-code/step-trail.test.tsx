import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { LoginError } from "../auth/login-flow";
import { type EmailCodeFormState, type EmailCodeLabels, EmailCodeFormView } from "./email-code-form";
import { type WhatsAppCodeLabels, WhatsAppCodeFormView } from "./whatsapp-code-form";
import { type WhatsAppCodeFormState, initialWhatsAppCodeState } from "./whatsapp-code-state";

// Ticket 027-g (maquette C6, partie 12) : le bloc placé après le formulaire (« ou » et « Continuer avec Google » de
// C6) est hors du formulaire du code, au premier temps seulement ; au second temps (code à saisir), il disparaît.

/** Textes factices : chaque clé rend son nom (seule la présence du bloc compte ici). */
const ANY_TEXT = new Proxy({}, { get: (_target, key) => String(key) });
const TRAIL = <div id="trail-block">Bloc Google</div>;

function renderWhatsApp(state: WhatsAppCodeFormState, withTrail = true) {
  return renderToStaticMarkup(
    <WhatsAppCodeFormView
      state={state}
      formAction={() => {}}
      isPending={false}
      labels={ANY_TEXT as WhatsAppCodeLabels}
      phoneStepHeading={<h1>Titre</h1>}
      idPrefix="c6"
      phoneStepFooter={<span>Lien e-mail</span>}
      phoneStepTrail={withTrail ? TRAIL : null}
    />,
  );
}

function renderEmail(state: Partial<EmailCodeFormState<LoginError>>, withTrail = true) {
  return renderToStaticMarkup(
    <EmailCodeFormView<LoginError>
      state={{
        step: "email",
        email: "",
        code: "",
        failedAttempts: 0,
        isCodeBlocked: false,
        ...state,
      }}
      formAction={() => {}}
      isPending={false}
      labels={ANY_TEXT as EmailCodeLabels<LoginError>}
      emailStepHeading={<h1>Titre</h1>}
      idPrefix="c6"
      emailStepFooter={<span>Lien WhatsApp</span>}
      emailStepTrail={withTrail ? TRAIL : null}
    />,
  );
}

describe("bloc après le formulaire du code (ticket 027-g)", () => {
  it("WhatsApp, premier temps : le bloc vient après le formulaire et son lien, hors du formulaire", () => {
    const html = renderWhatsApp(initialWhatsAppCodeState("+212 "));
    expect(html).toContain('id="trail-block"');
    expect(html.indexOf("Lien e-mail")).toBeLessThan(html.indexOf('id="trail-block"'));
    expect(html.indexOf("</form>")).toBeLessThan(html.indexOf('id="trail-block"'));
  });

  it("WhatsApp, second temps : aucun bloc", () => {
    const html = renderWhatsApp({
      ...initialWhatsAppCodeState("+212612345678"),
      step: "code",
      sentTo: "+212 6",
    });
    expect(html).toContain('id="c6-code"');
    expect(html).not.toContain('id="trail-block"');
  });

  it("WhatsApp, sans bloc : le formulaire seul, comme avant", () => {
    const html = renderWhatsApp(initialWhatsAppCodeState("+212 "), false);
    expect(html.startsWith("<form")).toBe(true);
  });

  it("e-mail, premier temps : le bloc vient après le formulaire et son lien, hors du formulaire", () => {
    const html = renderEmail({});
    expect(html.indexOf("Lien WhatsApp")).toBeLessThan(html.indexOf('id="trail-block"'));
    expect(html.indexOf("</form>")).toBeLessThan(html.indexOf('id="trail-block"'));
  });

  it("e-mail, second temps : aucun bloc ; sans bloc, le formulaire seul", () => {
    const html = renderEmail({ step: "code", email: "nadia@example.ma" });
    expect(html).toContain('id="c6-email-code"');
    expect(html).not.toContain('id="trail-block"');
    expect(renderEmail({}, false).startsWith("<form")).toBe(true);
  });
});
