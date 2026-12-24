import { LOGIN_CODE_VALIDITY_MIN, WHATSAPP_LOGIN_CODE_TEMPLATE } from "@rdv/domain";
import { buildWhatsAppTemplates } from "@rdv/i18n";
import { FakeWhatsAppClient } from "@rdv/integrations";
import { expect, it, vi } from "vitest";
import { createWhatsAppCodeServices } from "./whatsapp-code-services";

// Ticket 021-y, CA6 : le vrai envoi du code est lancé sans base, et comparé au modèle déposé chez Meta.
vi.mock("@rdv/db", () => ({
  recordWhatsAppAuthCodeSent: async () => undefined,
  recordAuthCodeMessage: async () => "envoi-1",
}));
vi.mock("../auth/auth", () => ({
  DELETION_IN_PROGRESS_CODE: "DELETION_IN_PROGRESS",
  issuePhoneLoginCode: async () => "482915",
}));
vi.mock("../server/rate-limit", () => ({}));

it.each(["fr", "ar"] as const)("CA6 : l'envoi du code correspond au modèle déposé (%s)", async (locale) => {
  const whatsApp = new FakeWhatsAppClient({ log: () => undefined });
  const services = createWhatsAppCodeServices({
    auth: {} as never,
    db: {} as never,
    whatsApp,
    locale,
    requestHeaders: new Headers(),
    rateLimitHashKey: "cle-de-test",
    dailyCap: 100,
  });
  await services.sendCode("+212612345678");

  expect(whatsApp.sentMessages).toHaveLength(1);
  const sent = whatsApp.sentMessages[0]!;
  const template = buildWhatsAppTemplates({
    loginCodeTemplateName: WHATSAPP_LOGIN_CODE_TEMPLATE,
    loginCodeValidityMin: LOGIN_CODE_VALIDITY_MIN,
  }).find((item) => item.name === sent.templateName && item.language === sent.language);
  expect(template?.category).toBe("AUTHENTICATION");

  // Corps écrit par Meta : une seule variable, par position (le modèle ne déclare pas de variables nommées).
  expect(template).not.toHaveProperty("parameter_format");
  expect(sent.bodyVariables).toEqual(["482915"]);

  const buttons = template!.components.flatMap((component) =>
    component.type === "BUTTONS" ? component.buttons : [],
  );
  const copyCodeIndex = buttons.findIndex((button) => button.type === "OTP");
  expect(copyCodeIndex).toBe(0);
  expect(sent.urlButton).toEqual({ index: copyCodeIndex, value: "482915" });
});
