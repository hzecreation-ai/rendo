import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { AddEmailError } from "../client-account/add-email-state";
import type { LoginError } from "../auth/login-flow";
import { CODE_INPUT_CLASS_NAME } from "./code-field";
import {
  type EmailCodeBoxError,
  type EmailCodeError,
  type EmailCodeFormState,
  type EmailCodeLabels,
  EmailCodeFormView,
  isEmailCodeBoxError,
} from "./email-code-form";

// Ticket 056 : vue commune du second temps « code e-mail » (C6, C7, P2), sans action propre ; champ du code commun
// (CA9) ; liste des erreurs en encadré tenue par le compilateur (CA8).

const ERRORS: Record<AddEmailError, string> = {
  emptyEmail: "Indiquez votre adresse e-mail.",
  invalidEmail: "Adresse invalide.",
  emailTaken: "Adresse déjà prise.",
  emptyCode: "Indiquez le code.",
  wrongCode: "Code faux.",
  expiredCode: "Code expiré.",
  tooManyAttempts: "Trop d'essais.",
  tooManyRequests: "Trop de demandes.",
  sendFailed: "Envoi impossible.",
  generic: "Erreur.",
};

const LABELS: EmailCodeLabels<AddEmailError> = {
  emailLabel: "Votre adresse e-mail",
  send: "Continuer",
  sending: "Envoi…",
  codeTitle: "Confirmez votre adresse e-mail",
  sentToBefore: "Nous avons envoyé un code à 6 chiffres à ",
  sentToAfter: ".",
  codeHint: "Regardez vos e-mails.",
  codeLabel: "Code à 6 chiffres",
  submit: "Continuer",
  signingIn: "Vérification…",
  resend: "Recevoir un nouveau code",
  resent: "Nouveau code envoyé.",
  changeEmail: "Changer d'adresse e-mail",
  offline: "Hors ligne",
  errors: ERRORS,
};

function render(
  state: Partial<EmailCodeFormState<AddEmailError>>,
  extra: { codeTitleClassName?: string } = {},
) {
  return renderToStaticMarkup(
    <EmailCodeFormView
      state={{
        step: "code",
        email: "nadia@example.ma",
        code: "",
        failedAttempts: 0,
        isCodeBlocked: false,
        ...state,
      }}
      formAction={() => {}}
      isPending={false}
      labels={LABELS}
      idPrefix="pro-profile"
      hiddenFields={{ displayName: "Nadia Tazi", profession: "Coach" }}
      {...extra}
    />,
  );
}

describe("EmailCodeFormView (ticket 056)", () => {
  it("CA9 : le champ du code est celui de `CodeField`, sans autre espacement des chiffres", () => {
    const html = render({});
    expect(html).toContain(CODE_INPUT_CLASS_NAME);
    expect(html).not.toContain("1.5vw");
    expect(html).toContain('autoComplete="one-time-code"');
    expect(html).toContain('maxLength="6"');
  });

  it("CA7 : mêmes `id` que l'ancien second temps de P2, champs cachés gardés, titre agrandi sur ordinateur", () => {
    const html = render({}, { codeTitleClassName: "min-[56em]:text-title-lg" });
    expect(html).toMatch(
      /<h1 id="pro-profile-email-code-title" tabindex="-1" class="[^"]*min-\[56em\]:text-title-lg/,
    );
    expect(html).toContain('id="pro-profile-email-sent-to"');
    expect(html).toContain('id="pro-profile-email-code"');
    expect(html).toContain('name="displayName" value="Nadia Tazi"');
    expect(html).toContain('name="profession" value="Coach"');
    expect(html).toContain('name="email" value="nadia@example.ma"');
    expect(html).toContain('value="change-email"');
  });

  it("erreur du code sous le champ ; erreur d'encadré en encadré", () => {
    expect(render({ error: "wrongCode" })).toContain(ERRORS.wrongCode);
    const boxed = render({ error: "expiredCode", isCodeBlocked: true });
    expect(boxed).toContain(ERRORS.expiredCode);
    expect(boxed).not.toContain('id="pro-profile-email-code"');
  });
});

describe("isEmailCodeBoxError (ticket 056, CA8)", () => {
  it("range chaque erreur en encadré ou sous un champ", () => {
    const boxed: EmailCodeBoxError[] = [
      "expiredCode",
      "tooManyAttempts",
      "tooManyRequests",
      "sendFailed",
      "generic",
      "deletionInProgress",
    ];
    for (const error of boxed) expect(isEmailCodeBoxError(error), error).toBe(true);
    for (const error of ["emptyEmail", "invalidEmail", "emailTaken", "emptyCode", "wrongCode"] as const) {
      expect(isEmailCodeBoxError(error), error).toBe(false);
    }
  });

  it("les erreurs de C6 et de C7/P2 sont toutes connues du formulaire commun (vérifié à la compilation)", () => {
    const login: EmailCodeError = "deletionInProgress" satisfies LoginError;
    const addEmail: EmailCodeError = "emailTaken" satisfies AddEmailError;
    // Une erreur propre à un écran, rangée nulle part, est refusée par le compilateur.
    // @ts-expect-error -- « fooBox » n'est ni une erreur de champ ni une erreur d'encadré du formulaire commun.
    type ScreenWithUnknownError = EmailCodeLabels<AddEmailError | "fooBox">;
    expect([login, addEmail]).toHaveLength(2);
    expect(null as ScreenWithUnknownError | null).toBeNull();
  });
});
