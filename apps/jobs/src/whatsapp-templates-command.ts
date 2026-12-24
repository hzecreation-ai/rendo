// Commandes des modèles WhatsApp (ticket 021-y), lancées à la main par `scripts/whatsapp-templates.mjs` : jamais par
// la tâche planifiée ni par la CI. N'importe rien de `@rdv/db` : aucune commande n'ouvre la base.
//
// Le jeton et les identifiants viennent des variables du terminal ; ils ne sont ni affichés, ni écrits, ni acceptés en
// argument (ils resteraient dans l'historique du terminal). Le numéro d'essai est demandé à l'écran pour la même
// raison : pnpm recopie les arguments au lancement.
import {
  LOGIN_CODE_VALIDITY_MIN,
  WHATSAPP_LOGIN_CODE_TEMPLATE,
  maskPhoneNumber,
  parseClientPhone,
} from "@rdv/domain";
import { type WhatsAppTemplate, buildWhatsAppTemplates } from "@rdv/i18n";
import {
  type MessageTemplateState,
  MessageTemplatesApi,
  WhatsAppAdminError,
  sendHelloWorld,
} from "@rdv/integrations";

export interface WhatsAppTemplatesCommandDeps {
  environment: Readonly<Record<string, string | undefined>>;
  print: (text: string) => void;
  /** Pose une question à l'écran ; rend une réponse vide si personne ne peut répondre. */
  ask: (question: string) => Promise<string>;
  /** Remplacée seulement par les tests. */
  fetch?: typeof fetch;
}

/** Erreur d'usage : son message s'affiche tel quel. */
export class WhatsAppCommandError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WhatsAppCommandError";
  }
}

/** Réponse attendue avant un dépôt ; toute autre réponse annule. */
const SUBMIT_CONFIRMATION = "oui";

/** États de Meta les plus courants ; un autre état est affiché tel quel. */
const STATUS_LABELS: Readonly<Record<string, string>> = {
  APPROVED: "accepté",
  PENDING: "en attente d'examen",
  REJECTED: "refusé",
  PAUSED: "suspendu",
  DISABLED: "désactivé",
};

/** Les huit modèles du produit (quatre modèles, en `fr` et `ar`). */
export function getProductTemplates(): WhatsAppTemplate[] {
  return buildWhatsAppTemplates({
    loginCodeTemplateName: WHATSAPP_LOGIN_CODE_TEMPLATE,
    loginCodeValidityMin: LOGIN_CODE_VALIDITY_MIN,
  });
}

/** Lance une commande ; rend `false` si elle s'est terminée avec au moins un échec. */
export async function runWhatsAppTemplatesCommand(
  command: string,
  extraArguments: readonly string[],
  deps: WhatsAppTemplatesCommandDeps,
): Promise<boolean> {
  if (extraArguments.length > 0) {
    // Jamais recopiés : ce peut être un jeton collé par erreur.
    throw new WhatsAppCommandError(
      "Cette commande ne prend aucun argument : les clés se posent en variables du terminal, le numéro est demandé " +
        "à l'écran. Si vous venez d'écrire un jeton ici, effacez l'historique du terminal.",
    );
  }
  switch (command) {
    case "print":
      deps.print(JSON.stringify(getProductTemplates(), null, 2));
      return true;
    case "submit":
      return submitTemplates(deps);
    case "status":
      return printStatus(deps);
    case "hello":
      return sendHello(deps);
    default:
      throw new WhatsAppCommandError(
        "Commande inconnue. Commandes : wa:templates:print, wa:templates:submit, wa:templates:status, wa:hello.",
      );
  }
}

async function submitTemplates(deps: WhatsAppTemplatesCommandDeps): Promise<boolean> {
  const { print, ask } = deps;
  const api = createApi(deps);
  const existing = await api.listTemplates();
  const toSubmit: WhatsAppTemplate[] = [];
  for (const template of getProductTemplates()) {
    const state = findState(existing, template);
    if (!state) {
      toSubmit.push(template);
      continue;
    }
    print(`Déjà chez Meta, pas redéposé : ${describeState(state)}`);
    if (hasOtherContent(state, template)) {
      print("  Attention : son texte ou ses boutons diffèrent de ceux du dépôt ; à corriger chez Meta.");
    }
  }
  if (toSubmit.length === 0) {
    print("Rien à déposer.");
    return true;
  }

  for (const template of toSubmit) print(`\n${describeTemplate(template)}`);
  const answer = await ask(
    `\nDéposer ces ${toSubmit.length} modèle(s) chez Meta ? Tapez « ${SUBMIT_CONFIRMATION} » pour confirmer : `,
  );
  if (answer.trim().toLowerCase() !== SUBMIT_CONFIRMATION) {
    print("Annulé : rien n'a été déposé.");
    return true;
  }

  let submittedCount = 0;
  for (const template of toSubmit) {
    const label = `${template.name} (${template.language})`;
    try {
      const created = await api.createTemplate(template);
      submittedCount += 1;
      print(`Déposé : ${label} : ${describeStatus(created.status)}`);
      if (created.category !== undefined && created.category !== template.category) {
        print(`  Attention : Meta l'a classé en ${created.category} au lieu de ${template.category}.`);
      }
    } catch (error) {
      if (!(error instanceof WhatsAppAdminError)) throw error;
      print(`Échec : ${label} : ${error.message}`);
      // Un refus ne concerne que ce modèle ; toute autre cause ferait échouer les suivants aussi.
      if (error.kind !== "REJECTED") break;
    }
  }
  print(`${submittedCount} modèle(s) déposé(s) sur ${toSubmit.length}.`);
  if (submittedCount === toSubmit.length) return true;
  print("La commande peut être relancée : les modèles déjà présents ne sont pas redéposés.");
  return false;
}

async function printStatus(deps: WhatsAppTemplatesCommandDeps): Promise<boolean> {
  const { print } = deps;
  const states = await createApi(deps).listTemplates();
  const templates = getProductTemplates();
  for (const template of templates) {
    const state = findState(states, template);
    print(state ? describeState(state) : `${template.name} (${template.language}) : absent, à déposer`);
  }
  const others = states.filter((state) => !templates.some((template) => isSameTemplate(state, template)));
  if (others.length > 0) print("Autres modèles du compte :");
  for (const state of others) print(describeState(state));
  return true;
}

async function sendHello(deps: WhatsAppTemplatesCommandDeps): Promise<boolean> {
  const [accessToken, phoneNumberId] = readVariables(deps, ["WHATSAPP_TOKEN", "WHATSAPP_PHONE_NUMBER_ID"]);
  const phone = parseClientPhone(await deps.ask("Numéro WhatsApp qui recevra l'essai (ex. +212 6…) : "));
  if (!phone.ok) throw new WhatsAppCommandError("Numéro non reconnu : rien n'a été envoyé.");
  await sendHelloWorld({ accessToken, phoneNumberId, fetch: deps.fetch }, phone.e164);
  deps.print(
    `Meta a accepté l'envoi de « hello_world » à ${maskPhoneNumber(phone.e164)}. ` +
      "Vérifiez que le message arrive sur le téléphone.",
  );
  return true;
}

function createApi(deps: WhatsAppTemplatesCommandDeps): MessageTemplatesApi {
  const [accessToken, businessAccountId] = readVariables(deps, ["WHATSAPP_TOKEN", "WHATSAPP_WABA_ID"]);
  return new MessageTemplatesApi({ accessToken, businessAccountId, fetch: deps.fetch });
}

/** Lit deux variables obligatoires ; une erreur ne cite que leur nom, jamais leur valeur. */
function readVariables(
  { environment }: WhatsAppTemplatesCommandDeps,
  names: readonly [string, string],
): [string, string] {
  const read = (name: string) => environment[name]?.trim() ?? "";
  const missing = names.filter((name) => read(name) === "");
  if (missing.length > 0) {
    throw new WhatsAppCommandError(`Variable absente ou vide dans ce terminal : ${missing.join(", ")}.`);
  }
  const malformed = names.filter((name) => !/^[\x21-\x7E]+$/.test(read(name)));
  if (malformed.length > 0) {
    throw new WhatsAppCommandError(
      `Variable mal collée (espace ou caractère inattendu) : ${malformed.join(", ")}.`,
    );
  }
  return [read(names[0]), read(names[1])];
}

function isSameTemplate(state: MessageTemplateState, template: WhatsAppTemplate): boolean {
  return state.name === template.name && state.language === template.language;
}

function findState(
  states: readonly MessageTemplateState[],
  template: WhatsAppTemplate,
): MessageTemplateState | undefined {
  return states.find((state) => isSameTemplate(state, template));
}

/**
 * Vrai si le modèle gardé par Meta n'a pas les mêmes textes et boutons que le dépôt. Les exemples ne sont pas comparés
 * (jamais montrés au client), ni le code de connexion, dont le texte est écrit par Meta.
 */
function hasOtherContent(state: MessageTemplateState, template: WhatsAppTemplate): boolean {
  if (template.category === "AUTHENTICATION" || !state.components) return false;
  return readVisibleContent(state.components) !== readVisibleContent(template.components);
}

function readVisibleContent(components: readonly unknown[]): string {
  type Item = { type?: unknown; text?: unknown; url?: unknown; buttons?: unknown } | null;
  const read = (item: Item) => [item?.type, item?.text, item?.url];
  return JSON.stringify(
    (components as Item[]).map((component) => [
      ...read(component),
      Array.isArray(component?.buttons) ? (component.buttons as Item[]).map(read) : [],
    ]),
  );
}

function describeStatus(status: string): string {
  const label = STATUS_LABELS[status];
  return label ? `${label} (${status})` : status;
}

function describeState(state: MessageTemplateState): string {
  const reason = state.rejectedReason ? `, motif : ${state.rejectedReason}` : "";
  return `${state.name} (${state.language}) : ${describeStatus(state.status)}${reason}`;
}

/** Ce qui sera déposé, lisible à l'écran avant la confirmation. */
function describeTemplate(template: WhatsAppTemplate): string {
  const lines = [`=== ${template.name} (${template.language}), catégorie ${template.category}`];
  for (const component of template.components) {
    if (component.type === "BUTTONS") {
      for (const button of component.buttons) {
        if (button.type === "OTP") lines.push("[bouton « Copier le code », libellé écrit par Meta]");
        else lines.push(button.type === "URL" ? `[${button.text}] ${button.url}` : `[${button.text}]`);
      }
    } else if ("text" in component) {
      lines.push(component.type === "FOOTER" ? `Pied : ${component.text}` : component.text);
    } else if ("code_expiration_minutes" in component) {
      lines.push(`Pied écrit par Meta : expiration ${component.code_expiration_minutes} minutes`);
    } else {
      lines.push(
        `Corps écrit par Meta, recommandation de sécurité : ${component.add_security_recommendation ? "oui" : "non"}`,
      );
    }
  }
  return lines.join("\n");
}
