import { type AppLocale, MESSAGES } from "@rdv/i18n";
import type { EmailMessage } from "@rdv/integrations";
import { createTranslator } from "next-intl";

/** Nom du produit dans l'e-mail (décision 28). */
const PRODUCT_NAME = "Rendo";

/**
 * E-mail du code de connexion (ticket 008 ; maquette P1, partie 11), dans la langue de l'écran.
 * Le code est aussi dans l'objet : il se lit dans la notification du téléphone sans ouvrir l'e-mail.
 */
export function buildLoginCodeEmail(locale: AppLocale, to: string, code: string): EmailMessage {
  const t = createTranslator({ locale, messages: MESSAGES[locale], namespace: "email.loginCode" });
  return {
    to,
    subject: t("subject", { code }),
    text: t("body", { code, product: PRODUCT_NAME }),
  };
}
