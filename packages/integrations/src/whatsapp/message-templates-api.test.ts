import { describe, expect, it, vi } from "vitest";
import { WHATSAPP_GRAPH_API_VERSION } from "./cloud-api-whatsapp-client";
import { MessageTemplatesApi, WhatsAppAdminError, sendHelloWorld } from "./message-templates-api";

// Aucun appel réel à Meta : chaque test passe sa propre fonction `fetch`, qui ne touche pas au réseau.

const TOKEN = "jeton-de-test";
const ACCOUNT_ID = "102290129340398";
const TEMPLATES_URL = `https://graph.facebook.com/${WHATSAPP_GRAPH_API_VERSION}/${ACCOUNT_ID}/message_templates`;
const definition = {
  name: "rappel_essai",
  language: "fr",
  category: "UTILITY",
  parameter_format: "NAMED",
  components: [{ type: "BODY", text: "Bonjour,\nVoir\u00A0: ici" }],
};

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function apiWith(fetchFn: typeof fetch): MessageTemplatesApi {
  return new MessageTemplatesApi({ accessToken: TOKEN, businessAccountId: ACCOUNT_ID, fetch: fetchFn });
}

async function errorOf(promise: Promise<unknown>): Promise<WhatsAppAdminError> {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(WhatsAppAdminError);
  return error as WhatsAppAdminError;
}

describe("dépôt d'un modèle", () => {
  it("adresse, jeton et corps exacts ; espaces insécables gardées", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () =>
      jsonResponse(200, { id: "594425479261596", status: "PENDING", category: "UTILITY" }),
    );
    expect(await apiWith(fetchFn).createTemplate(definition)).toEqual({
      id: "594425479261596",
      status: "PENDING",
      category: "UTILITY",
    });
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(url).toBe(TEMPLATES_URL);
    expect(init?.method).toBe("POST");
    expect(init?.headers).toEqual({ Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(JSON.parse(init?.body as string)).toEqual(definition);
  });

  it("sans parameter_format, le champ n'est pas envoyé", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => jsonResponse(200, { id: "1", status: "PENDING" }));
    await apiWith(fetchFn).createTemplate({
      name: "a",
      language: "ar",
      category: "AUTHENTICATION",
      components: [],
    });
    expect(JSON.parse(fetchFn.mock.calls[0]![1]?.body as string)).toEqual({
      name: "a",
      language: "ar",
      category: "AUTHENTICATION",
      components: [],
    });
  });
});

describe("lecture de l'état", () => {
  it("suit les pages par le curseur, jamais par l'adresse de Meta ; « NONE » n'est pas un motif", async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: [
            {
              id: "1",
              name: "a",
              language: "fr",
              status: "APPROVED",
              rejected_reason: "NONE",
              components: [{ type: "BODY", text: "Bonjour" }],
            },
          ],
          paging: { cursors: { after: "suite=" }, next: `https://exemple.test/?access_token=${TOKEN}` },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: [
            { id: "2", name: "a", language: "ar", status: "REJECTED", rejected_reason: "INVALID_FORMAT" },
          ],
          paging: { cursors: { after: "fin" } },
        }),
      );
    expect(await apiWith(fetchFn).listTemplates()).toEqual([
      {
        name: "a",
        language: "fr",
        status: "APPROVED",
        rejectedReason: undefined,
        components: [{ type: "BODY", text: "Bonjour" }],
      },
      { name: "a", language: "ar", status: "REJECTED", rejectedReason: "INVALID_FORMAT" },
    ]);
    const fields = "fields=name%2Clanguage%2Cstatus%2Crejected_reason%2Ccomponents&limit=100";
    expect(fetchFn.mock.calls.map(([url]) => url)).toEqual([
      `${TEMPLATES_URL}?${fields}`,
      `${TEMPLATES_URL}?${fields}&after=suite%3D`,
    ]);
    expect(fetchFn.mock.calls[0]![1]).toMatchObject({
      method: "GET",
      headers: { Authorization: `Bearer ${TOKEN}` },
    });
  });

  it("une pagination sans fin s'arrête", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () =>
      jsonResponse(200, { data: [], paging: { cursors: { after: "x" }, next: "https://exemple.test" } }),
    );
    expect((await errorOf(apiWith(fetchFn).listTemplates())).kind).toBe("UNAVAILABLE");
    expect(fetchFn).toHaveBeenCalledTimes(60);
  });
});

describe("erreurs", () => {
  it("refus : l'explication de Meta est montrée, jeton et identifiant du compte masqués", async () => {
    const fetchFn: typeof fetch = async () =>
      jsonResponse(400, {
        error: {
          message: "Invalid parameter",
          code: 100,
          error_subcode: 2388024,
          error_user_msg: `Déjà présent dans ${ACCOUNT_ID} (${TOKEN}).`,
        },
      });
    const error = await errorOf(apiWith(fetchFn).createTemplate(definition));
    expect(error).toMatchObject({ kind: "REJECTED", metaCode: 100 });
    expect(error.message).toBe("Meta refuse la demande (code 100, HTTP 400) : Déjà présent dans ••• (•••).");
  });

  it.each([190, 10, 200, 0])("code %i : accès refusé, texte de Meta jamais recopié", async (code) => {
    const fetchFn: typeof fetch = async () =>
      jsonResponse(401, { error: { message: `Malformed access token ${TOKEN.slice(0, 9)}`, code } });
    const error = await errorOf(apiWith(fetchFn).listTemplates());
    expect(error.kind).toBe("ACCESS");
    expect(error.message).not.toMatch(/jeton-de|Malformed/);
  });

  it.each([
    [429, undefined, "RATE_LIMITED"],
    [400, 80007, "RATE_LIMITED"],
    [502, undefined, "UNAVAILABLE"],
    [500, 2, "UNAVAILABLE"],
    [403, undefined, "ACCESS"],
  ])("HTTP %i, code %s : %s", async (status, code, kind) => {
    const fetchFn: typeof fetch = async () => jsonResponse(status, code ? { error: { code } } : {});
    expect((await errorOf(apiWith(fetchFn).listTemplates())).kind).toBe(kind);
  });

  it("hors ligne : erreur claire, sans le texte de l'erreur d'origine (elle peut citer le jeton)", async () => {
    const fetchFn: typeof fetch = async () => {
      throw new TypeError(`"Bearer ${TOKEN}" is an invalid header value`);
    };
    const error = await errorOf(apiWith(fetchFn).listTemplates());
    expect(error.message).toBe("Meta est injoignable : vérifiez la connexion à Internet.");
    expect(error.cause).toBeUndefined();
  });

  it("réseau lent : délai dépassé", async () => {
    const fetchFn: typeof fetch = (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
      });
    const api = new MessageTemplatesApi({
      accessToken: TOKEN,
      businessAccountId: ACCOUNT_ID,
      timeoutMs: 20,
      fetch: fetchFn,
    });
    expect((await errorOf(api.listTemplates())).message).toContain("délai de 20 ms dépassé");
  });

  it.each([{}, { data: [{ name: "a" }] }])("réponse illisible : %j", async (body) => {
    expect((await errorOf(apiWith(async () => jsonResponse(200, body)).listTemplates())).message).toBe(
      "Réponse de Meta illisible.",
    );
  });
});

describe("hello_world", () => {
  const connection = { accessToken: TOKEN, phoneNumberId: "106540352242922" };

  it("envoie le modèle d'essai de Meta, en anglais, au numéro donné", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => jsonResponse(200, { messages: [{ id: "wamid.X" }] }));
    await sendHelloWorld({ ...connection, fetch: fetchFn }, "+212612345678");
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(url).toBe(`https://graph.facebook.com/${WHATSAPP_GRAPH_API_VERSION}/106540352242922/messages`);
    expect(JSON.parse(init?.body as string)).toEqual({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: "+212612345678",
      type: "template",
      template: { name: "hello_world", language: { code: "en_US" } },
    });
  });

  it.each([131030, 131026])("refus %i : le numéro cité par Meta n'est pas recopié", async (code) => {
    const fetchFn: typeof fetch = async () =>
      jsonResponse(400, { error: { code, message: "(#1) not allowed: 212612345678" } });
    const error = await errorOf(sendHelloWorld({ ...connection, fetch: fetchFn }, "+212612345678"));
    expect(error.kind).toBe("REJECTED");
    expect(error.message).not.toContain("612345678");
    expect(error.message.includes("liste autorisée")).toBe(code === 131030);
  });
});
