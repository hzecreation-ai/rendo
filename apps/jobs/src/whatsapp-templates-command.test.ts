import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { LOGIN_CODE_VALIDITY_MIN, WHATSAPP_LOGIN_CODE_TEMPLATE, readReminderReplyButton } from "@rdv/domain";
import { type AppLocale, MESSAGES } from "@rdv/i18n";
import { describe, expect, it, vi } from "vitest";
import { getProductTemplates, runWhatsAppTemplatesCommand } from "./whatsapp-templates-command";

// Ticket 021-y. Aucun appel réel à Meta : `fetch` est toujours simulé.

const TOKEN = "jeton-secret-de-test";
const ACCOUNT_ID = "102290129340398";
const environment = {
  WHATSAPP_TOKEN: TOKEN,
  WHATSAPP_WABA_ID: ACCOUNT_ID,
  WHATSAPP_PHONE_NUMBER_ID: "106540352242922",
};

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

type State = {
  name: string;
  language: string;
  status: string;
  rejected_reason?: string;
  components?: unknown[];
};

/** Faux Meta : la liste donnée en lecture, `reply` à chaque dépôt ou envoi. */
function fakeMeta(
  existing: State[],
  reply: () => Response = () => jsonResponse(200, { id: "1", status: "PENDING" }),
) {
  return vi.fn<typeof fetch>(async (_url, init) =>
    init?.method === "GET" ? jsonResponse(200, { data: existing }) : reply(),
  );
}

async function run(
  command: string,
  options: {
    fetch?: ReturnType<typeof fakeMeta>;
    answer?: string;
    environment?: Record<string, string>;
    extraArguments?: string[];
  } = {},
) {
  const lines: string[] = [];
  const fetchFn = options.fetch ?? fakeMeta([]);
  const ask = vi.fn(async (question: string) => {
    lines.push(question);
    return options.answer ?? "";
  });
  let isSuccess: boolean | undefined;
  try {
    isSuccess = await runWhatsAppTemplatesCommand(command, options.extraArguments ?? [], {
      environment: options.environment ?? environment,
      print: (text) => lines.push(text),
      ask,
      fetch: fetchFn,
    });
  } catch (error) {
    // Le script affiche ce message : il est contrôlé avec le reste de la sortie.
    lines.push(`Échec : ${(error as Error).message}`);
  }
  const output = lines.join("\n");
  // CA8 : vrai pour toutes les commandes, réussies ou non.
  for (const secret of Object.values(environment)) expect(output).not.toContain(secret);
  const posts = fetchFn.mock.calls.filter(([, init]) => init?.method === "POST");
  return { isSuccess, output, posts, ask, fetchFn };
}

const allPresent = (status: string): State[] =>
  getProductTemplates().map(({ name, language }) => ({ name, language, status }));

describe("modèles du produit", () => {
  it("CA6 : nom et validité du code de connexion pris dans @rdv/domain", () => {
    const codes = getProductTemplates().filter((item) => item.name === WHATSAPP_LOGIN_CODE_TEMPLATE);
    expect(codes.map((item) => item.language)).toEqual(["fr", "ar"]);
    for (const template of codes) {
      expect(template.components).toContainEqual({
        type: "FOOTER",
        code_expiration_minutes: LOGIN_CODE_VALIDITY_MIN,
      });
    }
  });

  it.each(["fr", "ar"] as const)(
    "CA4 : libellés des boutons reconnus au retour (%s)",
    (locale: AppLocale) => {
      const labels = {
        confirm: [MESSAGES.fr.whatsapp.button.confirm, MESSAGES.ar.whatsapp.button.confirm],
        cancel: [MESSAGES.fr.whatsapp.button.cancel, MESSAGES.ar.whatsapp.button.cancel],
      };
      for (const name of ["rappel_sur_place", "rappel_visio"]) {
        const template = getProductTemplates().find(
          (item) => item.name === name && item.language === locale,
        )!;
        const replies = template.components
          .flatMap((component) => (component.type === "BUTTONS" ? component.buttons : []))
          .filter((button) => button.type === "QUICK_REPLY")
          .map(({ text }) => readReminderReplyButton({ payload: text, text }, labels));
        expect(replies).toEqual(["CONFIRM", "CANCEL"]);
      }
    },
  );
});

describe("wa:templates:print", () => {
  it("marche sans aucune variable ni réseau, et garde les espaces insécables", async () => {
    const { isSuccess, output, fetchFn } = await run("print", { environment: {} });
    expect(isSuccess).toBe(true);
    expect(JSON.parse(output)).toEqual(getProductTemplates());
    expect(output).toContain("Voir votre rendez-vous\u00A0:");
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

describe("wa:templates:submit", () => {
  it("montre les modèles, attend « oui », puis dépose les huit", async () => {
    const { isSuccess, output, posts, ask } = await run("submit", { answer: " Oui " });
    expect(isSuccess).toBe(true);
    expect(ask).toHaveBeenCalledOnce();
    expect(posts.map(([, init]) => JSON.parse(init?.body as string))).toEqual(getProductTemplates());
    const beforeQuestion = output.slice(0, output.indexOf("Tapez « oui »"));
    expect(beforeQuestion).toContain("=== rappel_visio (ar), catégorie UTILITY");
    expect(beforeQuestion).toContain("https://rendo.ma/visio/{{1}}");
    expect(beforeQuestion).toContain("Pied : Ce numéro ne lit pas les messages.");
    expect(output).toContain("8 modèle(s) déposé(s) sur 8.");
  });

  it.each(["", "o", "non", "yes"])("réponse « %s » : rien n'est déposé", async (answer) => {
    const { output, posts } = await run("submit", { answer });
    expect(posts).toEqual([]);
    expect(output).toContain("Annulé : rien n'a été déposé.");
  });

  it("un modèle déjà présent n'est pas redéposé, même refusé", async () => {
    const existing = [
      { name: "rappel_visio", language: "fr", status: "REJECTED", rejected_reason: "INVALID_FORMAT" },
    ];
    const { output, posts } = await run("submit", { fetch: fakeMeta(existing), answer: "oui" });
    const sent = posts.map(([, init]) => JSON.parse(init?.body as string) as State);
    expect(sent).toHaveLength(7);
    expect(sent.some((item) => item.name === "rappel_visio" && item.language === "fr")).toBe(false);
    expect(output).toContain(
      "Déjà chez Meta, pas redéposé : rappel_visio (fr) : refusé (REJECTED), motif : INVALID_FORMAT",
    );
  });

  it("tout est déjà là : aucune question, aucun dépôt", async () => {
    const { isSuccess, output, posts, ask } = await run("submit", { fetch: fakeMeta(allPresent("PENDING")) });
    expect(isSuccess).toBe(true);
    expect(posts).toEqual([]);
    expect(ask).not.toHaveBeenCalled();
    expect(output).toContain("Rien à déposer.");
  });

  it("déjà présent : contenu identique sans remarque, contenu différent signalé, jamais redéposé", async () => {
    const present = (change: (text: string) => string) =>
      getProductTemplates().map(({ name, language, components }) => ({
        name,
        language,
        status: "APPROVED",
        // Meta ne rend pas forcément les exemples.
        components: components.map((component) =>
          "text" in component
            ? { type: component.type, text: change(component.text) }
            : component.type === "BODY"
              ? { type: "BODY", text: "Texte écrit par Meta : {{1}}" }
              : component,
        ),
      }));
    const same = await run("submit", { fetch: fakeMeta(present((text) => text)), answer: "oui" });
    expect(same.output).not.toContain("Attention");

    // Une espace insécable perdue suffit : c'est ce que le ticket 021-z doit vérifier (S-043).
    const other = await run("submit", {
      fetch: fakeMeta(present((text) => text.replaceAll("\u00A0", " "))),
      answer: "oui",
    });
    expect(other.posts).toEqual([]);
    const lines = other.output.split("\n");
    const flagged = lines.filter((_line, index) => lines[index + 1]?.includes("diffèrent de ceux du dépôt"));
    expect(flagged).toEqual([
      "Déjà chez Meta, pas redéposé : rappel_sur_place (fr) : accepté (APPROVED)",
      "Déjà chez Meta, pas redéposé : rappel_visio (fr) : accepté (APPROVED)",
    ]);
  });

  it("déjà présent : un bouton différent est signalé", async () => {
    const template = getProductTemplates().find((item) => item.name === "rappel_visio")!;
    const components = JSON.parse(
      JSON.stringify(template.components).replace("rendo.ma/visio", "autre.ma/visio"),
    );
    const existing = [{ name: template.name, language: template.language, status: "APPROVED", components }];
    const { output } = await run("submit", { fetch: fakeMeta(existing) });
    expect(output).toContain("diffèrent de ceux du dépôt");
  });

  it("un refus n'arrête pas les autres ; la commande finit en échec", async () => {
    let count = 0;
    const meta = fakeMeta([], () => {
      count += 1;
      return count === 1
        ? jsonResponse(400, { error: { code: 100, message: "Invalid parameter" } })
        : jsonResponse(200, { id: "1", status: "PENDING", category: "MARKETING" });
    });
    const { isSuccess, output, posts } = await run("submit", { fetch: meta, answer: "oui" });
    expect(isSuccess).toBe(false);
    expect(posts).toHaveLength(8);
    expect(output).toContain("Échec : rappel_sur_place (fr) : Meta refuse la demande (code 100, HTTP 400)");
    expect(output).toContain("Meta l'a classé en MARKETING au lieu de UTILITY.");
    expect(output).toContain("7 modèle(s) déposé(s) sur 8.");
  });

  it("jeton refusé pendant le dépôt : arrêt au premier échec", async () => {
    const meta = fakeMeta([], () =>
      jsonResponse(401, { error: { code: 190, message: `Bad token ${TOKEN}` } }),
    );
    const { isSuccess, posts } = await run("submit", { fetch: meta, answer: "oui" });
    expect(isSuccess).toBe(false);
    expect(posts).toHaveLength(1);
  });
});

describe("wa:templates:status", () => {
  it("nom, langue, état et motif ; absents et autres modèles du compte", async () => {
    const { isSuccess, output } = await run("status", {
      fetch: fakeMeta([
        { name: "rappel_sur_place", language: "fr", status: "APPROVED", rejected_reason: "NONE" },
        { name: "rappel_sur_place", language: "ar", status: "REJECTED", rejected_reason: "INVALID_FORMAT" },
        { name: "rappel_visio", language: "fr", status: "PENDING" },
        { name: "hello_world", language: "en_US", status: "APPROVED" },
        { name: "code_connexion", language: "fr", status: "IN_APPEAL" },
      ]),
    });
    expect(isSuccess).toBe(true);
    expect(output.split("\n")).toEqual([
      "rappel_sur_place (fr) : accepté (APPROVED)",
      "rappel_sur_place (ar) : refusé (REJECTED), motif : INVALID_FORMAT",
      "rappel_visio (fr) : en attente d'examen (PENDING)",
      "rappel_visio (ar) : absent, à déposer",
      "annulation_par_le_professionnel (fr) : absent, à déposer",
      "annulation_par_le_professionnel (ar) : absent, à déposer",
      "code_connexion (fr) : IN_APPEAL",
      "code_connexion (ar) : absent, à déposer",
      "Autres modèles du compte :",
      "hello_world (en_US) : accepté (APPROVED)",
    ]);
  });

  it("hors ligne : erreur claire", async () => {
    const meta = vi.fn<typeof fetch>(async () => {
      throw new TypeError("fetch failed");
    });
    const { isSuccess, output } = await run("status", { fetch: meta });
    expect(isSuccess).toBeUndefined();
    expect(output).toBe("Échec : Meta est injoignable : vérifiez la connexion à Internet.");
  });
});

describe("wa:hello", () => {
  it("envoie au numéro tapé ; la sortie ne montre que le numéro masqué", async () => {
    const { isSuccess, output, posts } = await run("hello", { answer: "06 12 34 56 78" });
    expect(isSuccess).toBe(true);
    expect(JSON.parse(posts[0]![1]?.body as string)).toMatchObject({
      to: "+212612345678",
      template: { name: "hello_world" },
    });
    expect(output).toContain("+2126••••78");
    expect(output.replace(/\s/g, "")).not.toContain("12345678");
  });

  it("numéro non reconnu : rien n'est envoyé, la saisie n'est pas recopiée", async () => {
    const { output, posts } = await run("hello", { answer: "12345" });
    expect(posts).toEqual([]);
    expect(output).toContain("Numéro non reconnu : rien n'a été envoyé.");
    expect(output).not.toContain("12345");
  });
});

describe("variables et arguments", () => {
  it.each([
    ["submit", "WHATSAPP_WABA_ID"],
    ["status", "WHATSAPP_TOKEN"],
    ["hello", "WHATSAPP_TOKEN"],
    ["hello", "WHATSAPP_PHONE_NUMBER_ID"],
  ] as const)("%s sans %s : nomme la variable, sans réseau ni question", async (command, missing) => {
    const { output, fetchFn, ask } = await run(command, { environment: { ...environment, [missing]: " " } });
    expect(output).toBe(`Échec : Variable absente ou vide dans ce terminal : ${missing}.`);
    expect(fetchFn).not.toHaveBeenCalled();
    expect(ask).not.toHaveBeenCalled();
  });

  it("variable mal collée : nommée, valeur jamais montrée", async () => {
    const { output, fetchFn } = await run("status", {
      environment: { ...environment, WHATSAPP_TOKEN: `${TOKEN}\n${TOKEN}` },
    });
    expect(output).toContain("Variable mal collée (espace ou caractère inattendu) : WHATSAPP_TOKEN.");
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("un argument est refusé sans être recopié (jeton collé par erreur)", async () => {
    const { output, fetchFn } = await run("status", { extraArguments: [TOKEN] });
    expect(output).toContain("ne prend aucun argument");
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("commande inconnue", async () => {
    expect((await run("autre")).output).toContain("Commande inconnue");
  });
});

it("CA9 : le module des commandes n'importe pas la base, et la CI ne lance aucune commande wa:", () => {
  const read = (file: string) => readFileSync(path.resolve(import.meta.dirname, file), "utf8");
  expect(read("whatsapp-templates-command.ts")).not.toMatch(/from "(@rdv\/db|\.)/);
  const workflows = "../../../.github/workflows";
  const files = readdirSync(path.resolve(import.meta.dirname, workflows));
  expect(files).toContain("ci.yml");
  for (const file of files) {
    expect(read(`${workflows}/${file}`)).not.toMatch(/wa:(templates|hello)|whatsapp-templates\.mjs/);
  }
});
