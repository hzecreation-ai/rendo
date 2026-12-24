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
  return buildCodeEmail("email.loginCode", locale, to, code);
}

/**
 * E-mail du code qui ajoute une adresse à un compte existant (ticket 012-b ; textes du PO, fiche 027-e) : le même
 * pour « Mes rendez-vous » du client et pour « Votre profil » du professionnel entré par WhatsApp.
 */
export function buildAddEmailCodeEmail(locale: AppLocale, to: string, code: string): EmailMessage {
  return buildCodeEmail("email.addEmailCode", locale, to, code);
}

function buildCodeEmail(
  namespace: "email.loginCode" | "email.addEmailCode",
  locale: AppLocale,
  to: string,
  code: string,
): EmailMessage {
  const t = createTranslator({ locale, messages: MESSAGES[locale], namespace });
  return {
    to,
    locale,
    subject: t("subject", { code }),
    text: t("body", { code, product: PRODUCT_NAME }),
  };
}
