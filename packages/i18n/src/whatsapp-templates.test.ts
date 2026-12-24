import { describe, expect, it } from "vitest";
import type { AppLocale } from "./locales";
import { buildCancelledByProMessage, buildReminderMessage } from "./whatsapp-messages";
import {
  type WhatsAppTemplate,
  type WhatsAppTemplateButton,
  buildWhatsAppTemplates,
} from "./whatsapp-templates";

// Ticket 021-y : modèles déposés chez Meta. Le nom et la validité du code de connexion viennent de `@rdv/domain`,
// que ce paquet ne peut pas importer : le lien avec les vraies valeurs est testé dans `apps/jobs`.
const templates = buildWhatsAppTemplates({ loginCodeTemplateName: "code_essai", loginCodeValidityMin: 7 });
const textTemplates = templates.filter((template) => template.category === "UTILITY");
const NBSP = "\u00A0";

function find(name: string, language: AppLocale): WhatsAppTemplate {
  const template = templates.find((item) => item.name === name && item.language === language);
  if (!template) throw new Error(`Modèle absent : ${name} (${language}).`);
  return template;
}

function bodyOf(template: WhatsAppTemplate): { text: string; examples: Record<string, string> } {
  for (const component of template.components) {
    if (component.type === "BODY" && "text" in component) {
      const params = component.example.body_text_named_params;
      return {
        text: component.text,
        examples: Object.fromEntries(params.map((param) => [param.param_name, param.example])),
      };
    }
  }
  throw new Error("Corps absent.");
}

function footerOf(template: WhatsAppTemplate): string {
  for (const component of template.components) {
    if (component.type === "FOOTER" && "text" in component) return component.text;
  }
  throw new Error("Pied absent.");
}

function buttonsOf(template: WhatsAppTemplate): WhatsAppTemplateButton[] {
  return template.components.flatMap((component) => (component.type === "BUTTONS" ? component.buttons : []));
}

function fillBody(template: WhatsAppTemplate): string {
  const { text, examples } = bodyOf(template);
  return text.replace(/\{\{(\w+)\}\}/g, (match, name: string) => examples[name] ?? match);
}

const spoken = {
  fr: { proName: "Nadia Tazi", date: "mercredi 16 décembre", time: `16${NBSP}h${NBSP}00` },
  ar: { proName: "نادية التازي", date: "الأربعاء 16 دجنبر", time: "16:00" },
} as const;

describe("modèles WhatsApp déposés chez Meta", () => {
  it("quatre modèles, chacun en français et en arabe", () => {
    expect(templates.map((item) => `${item.name} ${item.language} ${item.category}`)).toEqual([
      "rappel_sur_place fr UTILITY",
      "rappel_sur_place ar UTILITY",
      "rappel_visio fr UTILITY",
      "rappel_visio ar UTILITY",
      "annulation_par_le_professionnel fr UTILITY",
      "annulation_par_le_professionnel ar UTILITY",
      "code_essai fr AUTHENTICATION",
      "code_essai ar AUTHENTICATION",
    ]);
  });

  describe.each(["fr", "ar"] as const)(
    "CA1 : texte rempli identique au message de l'appli (%s)",
    (locale) => {
      it.each([
        ["rappel_sur_place", false],
        ["rappel_visio", true],
      ])("%s", (name, isVideo) => {
        const template = find(name, locale);
        const message = buildReminderMessage(
          locale,
          {
            ...spoken[locale],
            manageUrl: `https://rendo.ma/rdv/${bodyOf(template).examples.manage_token}`,
          },
          { isVideo },
        );
        const { date, time } = bodyOf(template).examples;
        const filled = fillBody(template);
        // Seules étoiles permises : une avant la date, une après l'heure.
        expect(filled.split("*")).toHaveLength(3);
        expect(filled.replace(`*${date}`, date!).replace(`${time}*`, time!)).toBe(message.body);
        expect(footerOf(template)).toBe(message.footer);
        expect(buttonsOf(template).map((button) => ("text" in button ? button.text : ""))).toEqual(
          message.buttons,
        );
      });

      it("annulation_par_le_professionnel", () => {
        const template = find("annulation_par_le_professionnel", locale);
        const message = buildCancelledByProMessage(locale, spoken[locale]);
        expect(fillBody(template)).toBe(message.body);
        expect(footerOf(template)).toBe(message.footer);
        expect(buttonsOf(template)).toEqual([]);
      });
    },
  );

  describe("CA3 : règles de Meta", () => {
    it.each(textTemplates.map((item) => [`${item.name} (${item.language})`, item] as const))(
      "%s",
      (_label, template) => {
        const { text, examples } = bodyOf(template);
        // Le gras ne protège pas une variable : les étoiles sont retirées avant le contrôle.
        const plain = text.replaceAll("*", "").trim();
        expect(plain).not.toMatch(/^\{\{/);
        expect(plain).not.toMatch(/\}\}$/);
        expect(plain).not.toMatch(/\}\}\s*\{\{/);
        expect(text.length).toBeLessThanOrEqual(1024);
        expect(fillBody(template).length).toBeLessThanOrEqual(1024);

        // Chaque variable du texte a un exemple, une seule fois, et inversement.
        const names = [...text.matchAll(/\{\{(\w+)\}\}/g)].map((match) => match[1]!);
        expect(names.toSorted()).toEqual(Object.keys(examples).toSorted());
        expect(names.every((name) => /^[a-z_]+$/.test(name))).toBe(true);
        expect(template.parameter_format).toBe("NAMED");
        expect(text.replace(/\{\{\w+\}\}/g, "")).not.toMatch(/[{}]/);

        const footer = footerOf(template);
        expect(footer.length).toBeLessThanOrEqual(60);
        expect(footer).not.toMatch(/[{}]/);
        for (const button of buttonsOf(template)) {
          if (!("text" in button)) throw new Error("Bouton sans libellé.");
          expect(button.text.length).toBeLessThanOrEqual(25);
          expect(button.text).not.toMatch(/[{}]/);
        }
      },
    );
  });

  it.each(["fr", "ar"] as const)("CA4 : boutons de rappel_visio, visio en position 2 (%s)", (locale) => {
    const buttons = buttonsOf(find("rappel_visio", locale));
    expect(buttons.map((button) => button.type)).toEqual(["QUICK_REPLY", "QUICK_REPLY", "URL"]);
    expect(buttons[2]).toMatchObject({
      url: "https://rendo.ma/visio/{{1}}",
      example: [expect.stringMatching(/^[A-Za-z0-9]{22}$/)],
    });
  });

  it("CA5 : espaces insécables du français gardées, y compris une fois en JSON", () => {
    const json = JSON.stringify(find("rappel_visio", "fr"));
    expect(json).toContain(`Voir votre rendez-vous${NBSP}:`);
    expect(json).toContain(`«${NBSP}Rejoindre la visio${NBSP}»${NBSP}: rien à installer.`);
    expect(json).toContain(`16${NBSP}h${NBSP}00 (heure du Maroc, GMT)`);
  });

  it.each(["fr", "ar"] as const)("CA6 : code de connexion, options seulement, aucun texte (%s)", (locale) => {
    expect(find("code_essai", locale)).toEqual({
      name: "code_essai",
      language: locale,
      category: "AUTHENTICATION",
      components: [
        { type: "BODY", add_security_recommendation: true },
        { type: "FOOTER", code_expiration_minutes: 7 },
        { type: "BUTTONS", buttons: [{ type: "OTP", otp_type: "COPY_CODE" }] },
      ],
    });
  });
});
