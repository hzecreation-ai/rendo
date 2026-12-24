import { describe, expect, it, vi } from "vitest";
import {
  buildTemplateRequestBody,
  classifyWhatsAppErrorCode,
  CloudApiWhatsAppClient,
  WHATSAPP_GRAPH_API_VERSION,
} from "./cloud-api-whatsapp-client";
import { WhatsAppSendError, type WhatsAppTemplateMessage } from "./whatsapp-client";

// Aucun appel réel à Meta : chaque test passe sa propre fonction `fetch`, qui ne touche pas au réseau.

const TOKEN = "jeton-de-test";
const reminder: WhatsAppTemplateMessage = {
  to: "+212612345678",
  templateName: "rappel_visio",
  language: "fr",
  bodyVariables: ["Nadia Tazi", "jeudi 17 décembre", "10 h 30"],
  urlButton: { index: 2, value: "AbC-123_xyz" },
};

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function clientWith(fetchFn: typeof fetch, timeoutMs?: number): CloudApiWhatsAppClient {
  return new CloudApiWhatsAppClient({
    accessToken: TOKEN,
    phoneNumberId: "106540352242922",
    fetch: fetchFn,
    ...(timeoutMs === undefined ? {} : { timeoutMs }),
  });
}

/** Réponse d'erreur au format de Meta (page « Error codes »). */
function metaError(code: number): unknown {
  return {
    error: {
      message: "(#131026) Message undeliverable to +212612345678",
      type: "OAuthException",
      code,
      error_data: { messaging_product: "whatsapp", details: "détail" },
      fbtrace_id: "Az8or2yhqkZfEZ-_4Qn_Bam",
    },
  };
}

async function sendError(client: CloudApiWhatsAppClient): Promise<WhatsAppSendError> {
  const error = await client.sendTemplate(reminder).catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(WhatsAppSendError);
  return error as WhatsAppSendError;
}

describe("vrai client WhatsApp (Cloud API de Meta), sans réseau", () => {
  it("envoie le modèle à la bonne adresse avec le jeton, et rend l'identifiant du message", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () =>
      jsonResponse(200, {
        messaging_product: "whatsapp",
        contacts: [{ input: "+212612345678", wa_id: "212612345678" }],
        messages: [
          { id: "wamid.HBgLMTY1MDM4Nzk0MzkVAgARGBJBRkJENzExMTRFRjk2NTI1OTEA", message_status: "accepted" },
        ],
      }),
    );
    const result = await clientWith(fetchFn).sendTemplate(reminder);
    expect(result).toEqual({ messageId: "wamid.HBgLMTY1MDM4Nzk0MzkVAgARGBJBRkJENzExMTRFRjk2NTI1OTEA" });

    const [url, init] = fetchFn.mock.calls[0]!;
    expect(url).toBe(`https://graph.facebook.com/${WHATSAPP_GRAPH_API_VERSION}/106540352242922/messages`);
    expect(init?.method).toBe("POST");
    expect(init?.headers).toMatchObject({
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
    });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(JSON.parse(init?.body as string)).toEqual(buildTemplateRequestBody(reminder));
  });

  it("corps : variables par position, bouton lien à son index, valeur encodée", () => {
    expect(buildTemplateRequestBody({ ...reminder, urlButton: { index: 2, value: "a b/ç" } })).toEqual({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: "+212612345678",
      type: "template",
      template: {
        name: "rappel_visio",
        language: { code: "fr" },
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: "Nadia Tazi" },
              { type: "text", text: "jeudi 17 décembre" },
              { type: "text", text: "10 h 30" },
            ],
          },
          {
            type: "button",
            sub_type: "url",
            index: "2",
            parameters: [{ type: "text", text: "a%20b%2F%C3%A7" }],
          },
        ],
      },
    });
  });

  it("corps : variables nommées en arabe, nom très long gardé en entier, sans bouton", () => {
    const longName = "عبد الرحمن بن محمد ".repeat(20).trim();
    const body = buildTemplateRequestBody({
      to: "+212612345678",
      templateName: "rappel_sur_place",
      language: "ar",
      bodyVariables: { professional_name: longName, time: "10:30" },
    });
    expect(body.template).toEqual({
      name: "rappel_sur_place",
      language: { code: "ar" },
      components: [
        {
          type: "body",
          parameters: [
            { type: "text", parameter_name: "professional_name", text: longName },
            { type: "text", parameter_name: "time", text: "10:30" },
          ],
        },
      ],
    });
  });

  // Ticket 027-y, CA4 : modèle « authentification », bouton « Copier le code » ; Meta attend le même code deux fois.
  it.each(["fr", "ar"] as const)(
    "corps de code_connexion (%s) : code dans le corps, puis bouton",
    (language) => {
      expect(
        buildTemplateRequestBody({
          to: "+212612345678",
          templateName: "code_connexion",
          language,
          bodyVariables: ["048213"],
          urlButton: { index: 0, value: "048213" },
        }),
      ).toEqual({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: "+212612345678",
        type: "template",
        template: {
          name: "code_connexion",
          language: { code: language },
          components: [
            { type: "body", parameters: [{ type: "text", text: "048213" }] },
            { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: "048213" }] },
          ],
        },
      });
    },
  );

  it("corps : modèle sans variable ni bouton, pas de composants", () => {
    const body = buildTemplateRequestBody({ ...reminder, bodyVariables: [], urlButton: undefined });
    expect(body.template).toEqual({ name: "rappel_visio", language: { code: "fr" } });
  });

  it.each([
    [131026, "NOT_ON_WHATSAPP"],
    [131048, "RATE_LIMITED"],
    [130429, "RATE_LIMITED"],
    [80007, "RATE_LIMITED"],
    [4, "RATE_LIMITED"],
    [131056, "RATE_LIMITED"],
    [132001, "REJECTED"],
    [132000, "REJECTED"],
    [190, "REJECTED"],
    [368, "REJECTED"],
    [100, "REJECTED"],
    [2, "UNAVAILABLE"],
    [131016, "UNAVAILABLE"],
    [131000, "UNAVAILABLE"],
  ] as const)("code d'erreur %i de Meta → %s", async (code, kind) => {
    expect(classifyWhatsAppErrorCode(code)).toBe(kind);
    const error = await sendError(clientWith(async () => jsonResponse(400, metaError(code))));
    expect(error).toMatchObject({ kind, metaCode: code, isTimeout: false });
  });

  it("le message d'erreur ne recopie ni le texte de Meta (qui peut citer le numéro) ni le jeton", async () => {
    const error = await sendError(clientWith(async () => jsonResponse(400, metaError(131026))));
    expect(error.message).toBe("WhatsApp : envoi refusé (code 131026, HTTP 400).");
    expect(error.message).not.toContain("612345678");
    expect(error.message).not.toContain(TOKEN);
  });

  it.each([
    [429, "RATE_LIMITED"],
    [500, "UNAVAILABLE"],
    [503, "UNAVAILABLE"],
    [400, "REJECTED"],
  ] as const)("réponse HTTP %i sans code de Meta → %s", async (status, kind) => {
    const error = await sendError(clientWith(async () => new Response("<html>erreur</html>", { status })));
    expect(error).toMatchObject({ kind, metaCode: undefined });
  });

  // Ticket 021-c : un envoi dont on ne connaît pas l'issue ne doit jamais être refait automatiquement.
  it.each([
    [500, true],
    [502, true],
    [429, false],
    [400, false],
  ] as const)("réponse HTTP %i sans code de Meta : issue inconnue = %s", async (status, isOutcomeUnknown) => {
    const error = await sendError(clientWith(async () => new Response("<html>erreur</html>", { status })));
    expect(error.isOutcomeUnknown).toBe(isOutcomeUnknown);
  });

  it("erreur avec un code de Meta (même une panne) : issue connue, rien n'est parti", async () => {
    const error = await sendError(clientWith(async () => jsonResponse(503, metaError(131016))));
    expect(error).toMatchObject({ kind: "UNAVAILABLE", isOutcomeUnknown: false });
  });

  it("réponse acceptée mais sans identifiant de message → panne, issue inconnue", async () => {
    const error = await sendError(clientWith(async () => jsonResponse(200, { messages: [] })));
    expect(error).toMatchObject({ kind: "UNAVAILABLE", isOutcomeUnknown: true });
  });

  it("réseau coupé en cours de route → panne, issue inconnue", async () => {
    const error = await sendError(
      clientWith(async () => {
        throw new TypeError("fetch failed", {
          cause: Object.assign(new Error("reset"), { code: "ECONNRESET" }),
        });
      }),
    );
    expect(error).toMatchObject({ kind: "UNAVAILABLE", isTimeout: false, isOutcomeUnknown: true });
    expect(error.isRetryable).toBe(true);
  });

  it.each(["ENOTFOUND", "ECONNREFUSED", "EAI_AGAIN", "UND_ERR_CONNECT_TIMEOUT"])(
    "connexion jamais ouverte (%s) → panne, issue connue (rien d'envoyé)",
    async (code) => {
      const error = await sendError(
        clientWith(async () => {
          throw new TypeError("fetch failed", { cause: Object.assign(new Error("connexion"), { code }) });
        }),
      );
      expect(error).toMatchObject({ kind: "UNAVAILABLE", isOutcomeUnknown: false });
    },
  );

  it("réseau trop lent → délai dépassé, compté comme une panne", async () => {
    // Ne répond jamais : seul le délai d'attente (20 ms ici) arrête la demande.
    const neverAnswers: typeof fetch = (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
      });
    const error = await sendError(clientWith(neverAnswers, 20));
    expect(error).toMatchObject({ kind: "UNAVAILABLE", isTimeout: true, isOutcomeUnknown: true });
    expect(error.message).toBe("WhatsApp : délai d'attente dépassé (20 ms).");
  });

  it("refuse d'être créé sans jeton ou sans identifiant du numéro", () => {
    expect(() => new CloudApiWhatsAppClient({ accessToken: "", phoneNumberId: "1" })).toThrow();
    expect(() => new CloudApiWhatsAppClient({ accessToken: TOKEN, phoneNumberId: "" })).toThrow();
  });
});
