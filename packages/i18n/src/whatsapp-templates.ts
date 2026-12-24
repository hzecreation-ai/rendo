import { LOCALES, type AppLocale } from "./locales";
import { MESSAGES } from "./messages";
import { formatMessageTime } from "./whatsapp-messages";

/**
 * Modèles WhatsApp du produit, tels qu'ils sont déposés chez Meta (ticket 021-y) : données pures, au format JSON de
 * `POST /{version}/{WABA-ID}/message_templates`. Les textes viennent des clés `whatsapp.*` ; un test vérifie que le
 * modèle, une fois rempli, est identique au message construit par `whatsapp-messages.ts`.
 *
 * Documentation officielle de Meta, lue le 2026-12-24 :
 * - variables nommées (`parameter_format`, `body_text_named_params`) :
 *   https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/overview
 * - corps, pied, boutons (l'exemple d'un bouton « lien » est la seule fin de l'adresse ; les réponses rapides se
 *   suivent, sans autre bouton entre elles) :
 *   https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/components
 * - modèle d'authentification à bouton « Copier le code » :
 *   https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/authentication-templates/copy-code-button-authentication-templates/
 */

/** Adresse du site écrite dans les modèles. Fixe : la changer oblige à redéposer les modèles chez Meta. */
const TEMPLATE_SITE_URL = "https://rendo.ma";

export type WhatsAppTemplateButton =
  | { type: "QUICK_REPLY"; text: string }
  | { type: "URL"; text: string; url: string; example: string[] }
  /** Sans `text` : Meta écrit lui-même « Copier le code » dans la langue du modèle. */
  | { type: "OTP"; otp_type: "COPY_CODE" };

export type WhatsAppTemplateComponent =
  | {
      type: "BODY";
      text: string;
      example: { body_text_named_params: { param_name: string; example: string }[] };
    }
  | { type: "BODY"; add_security_recommendation: boolean }
  | { type: "FOOTER"; text: string }
  | { type: "FOOTER"; code_expiration_minutes: number }
  | { type: "BUTTONS"; buttons: WhatsAppTemplateButton[] };

/** Un modèle dans une langue, au format attendu par Meta. */
export interface WhatsAppTemplate {
  name: string;
  language: AppLocale;
  category: "UTILITY" | "AUTHENTICATION";
  /** Absent du modèle d'authentification : son corps est écrit par Meta, avec le code en première position. */
  parameter_format?: "NAMED";
  components: WhatsAppTemplateComponent[];
}

/** Ce que ce module ne peut pas lire lui-même dans `@rdv/domain` (il ne dépend d'aucun autre module). */
export interface WhatsAppTemplateSettings {
  /** Nom du modèle du code de connexion (`WHATSAPP_LOGIN_CODE_TEMPLATE`). */
  loginCodeTemplateName: string;
  /** Validité du code, en minutes (`LOGIN_CODE_VALIDITY_MIN`). */
  loginCodeValidityMin: number;
}

/** Variables du corps, sous les noms envoyés par `apps/jobs/src/send-due-reminders.ts`. */
type BodyVariable = "pro_name" | "date" | "time" | "manage_token";

/** Exemples fictifs montrés à Meta (`docs/design/maquettes/messages-whatsapp.md`, partie 2) ; jetons inventés. */
const NBSP = "\u00A0";
const MANAGE_TOKEN_EXAMPLE = "Zr4ExempleDeLienRappel";
const JOIN_VIDEO_TOKEN_EXAMPLE = "Qp9ExempleDeLienVisio1";
const EXAMPLES: Readonly<Record<AppLocale, Readonly<Record<BodyVariable, string>>>> = {
  fr: {
    pro_name: "Nadia Tazi",
    date: "mercredi 16 décembre",
    time: formatMessageTime("fr", `16${NBSP}h${NBSP}00`),
    manage_token: MANAGE_TOKEN_EXAMPLE,
  },
  ar: {
    pro_name: "نادية التازي",
    date: "الأربعاء 16 دجنبر",
    time: formatMessageTime("ar", "16:00"),
    manage_token: MANAGE_TOKEN_EXAMPLE,
  },
};

/** Tous les modèles à déposer : quatre modèles, chacun dans toutes les langues du produit. */
export function buildWhatsAppTemplates(settings: WhatsAppTemplateSettings): WhatsAppTemplate[] {
  return [
    ...LOCALES.map((locale) => buildReminderTemplate(locale, { isVideo: false })),
    ...LOCALES.map((locale) => buildReminderTemplate(locale, { isVideo: true })),
    ...LOCALES.map(buildCancelledByProTemplate),
    ...LOCALES.map((locale) => buildLoginCodeTemplate(locale, settings)),
  ];
}

function buildReminderTemplate(locale: AppLocale, options: { isVideo: boolean }): WhatsAppTemplate {
  const { whatsapp } = MESSAGES[locale];
  const text = [
    whatsapp.greeting,
    // Date et heure en gras (`*…*`), d'un seul tenant.
    insertVariables(whatsapp.reminder.body, {
      proName: "{{pro_name}}",
      date: "*{{date}}",
      time: "{{time}}*",
    }),
    "",
    whatsapp.reminder.actions,
    ...(options.isVideo ? [whatsapp.reminder.videoHint] : []),
    "",
    whatsapp.reminder.manageLink,
    `${TEMPLATE_SITE_URL}/rdv/{{manage_token}}`,
    "",
    whatsapp.contactPro,
  ].join("\n");

  // Ordre fixe : `send-due-reminders.ts` remplit le bouton de la visio par sa position (2).
  const buttons: WhatsAppTemplateButton[] = [
    { type: "QUICK_REPLY", text: whatsapp.button.confirm },
    { type: "QUICK_REPLY", text: whatsapp.button.cancel },
  ];
  if (options.isVideo) {
    buttons.push({
      type: "URL",
      text: whatsapp.button.joinVideo,
      url: `${TEMPLATE_SITE_URL}/visio/{{1}}`,
      example: [JOIN_VIDEO_TOKEN_EXAMPLE],
    });
  }

  return {
    name: options.isVideo ? "rappel_visio" : "rappel_sur_place",
    language: locale,
    category: "UTILITY",
    parameter_format: "NAMED",
    components: [
      buildBody(locale, text, ["pro_name", "date", "time", "manage_token"]),
      { type: "FOOTER", text: whatsapp.footer },
      { type: "BUTTONS", buttons },
    ],
  };
}

function buildCancelledByProTemplate(locale: AppLocale): WhatsAppTemplate {
  const { whatsapp } = MESSAGES[locale];
  const text = [
    whatsapp.greeting,
    insertVariables(whatsapp.cancelledByPro.body, {
      proName: "{{pro_name}}",
      date: "{{date}}",
      time: "{{time}}",
    }),
    whatsapp.cancelledByPro.next,
  ].join("\n");
  return {
    name: "annulation_par_le_professionnel",
    language: locale,
    category: "UTILITY",
    parameter_format: "NAMED",
    components: [
      buildBody(locale, text, ["pro_name", "date", "time"]),
      { type: "FOOTER", text: whatsapp.footer },
    ],
  };
}

/** Texte entièrement imposé par Meta (S-067) : on ne choisit que les options. */
function buildLoginCodeTemplate(locale: AppLocale, settings: WhatsAppTemplateSettings): WhatsAppTemplate {
  return {
    name: settings.loginCodeTemplateName,
    language: locale,
    category: "AUTHENTICATION",
    components: [
      { type: "BODY", add_security_recommendation: true },
      { type: "FOOTER", code_expiration_minutes: settings.loginCodeValidityMin },
      { type: "BUTTONS", buttons: [{ type: "OTP", otp_type: "COPY_CODE" }] },
    ],
  };
}

function buildBody(
  locale: AppLocale,
  text: string,
  variables: readonly BodyVariable[],
): WhatsAppTemplateComponent {
  return {
    type: "BODY",
    text,
    example: {
      body_text_named_params: variables.map((name) => ({
        param_name: name,
        example: EXAMPLES[locale][name],
      })),
    },
  };
}

/** Remplace les `{nom}` d'une clé par les variables de Meta ; un nom inconnu est une erreur, jamais déposé tel quel. */
function insertVariables(text: string, variables: Readonly<Record<string, string>>): string {
  return text.replace(/\{(\w+)\}/g, (_match, name: string) => {
    const variable = variables[name];
    if (variable === undefined) throw new Error(`Modèle WhatsApp : variable inconnue « ${name} ».`);
    return variable;
  });
}
