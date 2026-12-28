import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EmailSendError } from "./email-sender";
import { ResendEmailSender } from "./resend-email-sender";

// Aucun appel réel à Resend : chaque test passe sa propre fonction `fetch`, et les minuteries sont simulées.

const API_KEY = "cle-factice-de-test";
const FROM = "Rendo <codes@example.com>";
const message = {
  locale: "fr" as const,
  to: "nadia.tazi@example.com",
  subject: "Votre code de connexion\u00A0: 482915",
  text: "Bonjour,\nVoici votre code : 482915",
};
const SANDBOX_MESSAGE =
  "You can only send testing emails to your own email address (titulaire@example.org). To send emails to other recipients, please verify a domain at resend.com/domains, and change the `from` address to an email using this domain.";

type FetchMock = ReturnType<typeof vi.fn<typeof fetch>>;

const accepted = () => Response.json({ id: "49a3999c-0ce1-4ea6-ab68-afcd6dc2e794" });

function refused(status: number, name?: string, text = "", headers: Record<string, string> = {}): Response {
  return Response.json({ statusCode: status, name, message: text }, { status, headers });
}

/** Joue les étapes dans l'ordre ; la dernière se répète. */
function fetchPlaying(...steps: (() => Response | Promise<Response>)[]): FetchMock {
  let call = 0;
  return vi.fn<typeof fetch>(async () => steps[Math.min(call++, steps.length - 1)]!());
}

const networkDown = () => Promise.reject(new TypeError("fetch failed"));

/** Ne répond jamais ; s'arrête quand la demande est abandonnée, comme le vrai `fetch`. */
const neverAnswering = () =>
  vi.fn<typeof fetch>(
    (_url, init) =>
      new Promise((_resolve, reject) => {
        init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason));
      }),
  );

function headersOf(fetchFn: FetchMock, call: number): Record<string, string> {
  return fetchFn.mock.calls[call]![1]!.headers as Record<string, string>;
}

describe("vrai service d'e-mail (Resend), sans réseau", () => {
  const lines: string[] = [];
  beforeEach(() => {
    lines.length = 0;
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  /** Lance l'envoi et note son issue, sans faire avancer les minuteries. */
  function start(fetchFn: typeof fetch, to = message.to) {
    const outcome: { isSent?: boolean; error?: unknown } = {};
    const sender = new ResendEmailSender({
      apiKey: API_KEY,
      from: FROM,
      fetch: fetchFn,
      log: (line) => lines.push(line),
    });
    void sender.send({ ...message, to }).then(
      () => (outcome.isSent = true),
      (error: unknown) => (outcome.error = error),
    );
    return outcome;
  }

  /** Envoi mené jusqu'au bout, toutes attentes comprises. */
  async function run(fetchFn: typeof fetch, to?: string) {
    const outcome = start(fetchFn, to);
    await vi.runAllTimersAsync();
    return outcome;
  }

  async function runToError(fetchFn: typeof fetch, to?: string): Promise<EmailSendError> {
    const { error } = await run(fetchFn, to);
    expect(error).toBeInstanceOf(EmailSendError);
    return error as EmailSendError;
  }

  it("CA1 : adresse, en-têtes et corps attendus par Resend", async () => {
    const fetchFn = fetchPlaying(accepted);
    expect(await run(fetchFn)).toEqual({ isSent: true });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(url).toBe("https://api.resend.com/emails");
    expect(init?.method).toBe("POST");
    expect(init?.headers).toEqual({
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": expect.stringMatching(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/),
    });
    expect(JSON.parse(init?.body as string)).toEqual({
      from: FROM,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: '<div dir="ltr" lang="fr">Bonjour,<br>Voici votre code : 482915</div>',
    });
    expect(lines).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("012-b, CA1 : e-mail arabe, texte simple gardé et HTML de droite à gauche", async () => {
    const fetchFn = fetchPlaying(accepted);
    const sender = new ResendEmailSender({ apiKey: API_KEY, from: FROM, fetch: fetchFn });
    await sender.send({ to: message.to, locale: "ar", subject: "الرمز", text: "مرحبًا،\nالرمز: 482915" });
    expect(JSON.parse(fetchFn.mock.calls[0]![1]!.body as string)).toMatchObject({
      text: "مرحبًا،\nالرمز: 482915",
      html: '<div dir="rtl" lang="ar">مرحبًا،<br>الرمز: 482915</div>',
    });
  });

  it("CA3 : 3 tentatives au plus, après 0,5 s puis 1,5 s", async () => {
    const fetchFn = fetchPlaying(networkDown);
    const outcome = start(fetchFn);
    await vi.advanceTimersByTimeAsync(499);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchFn).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1_499);
    expect(fetchFn).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchFn).toHaveBeenCalledTimes(3);
    expect(outcome.error).toMatchObject({ kind: "UNAVAILABLE" });
    await vi.runAllTimersAsync();
    expect(fetchFn).toHaveBeenCalledTimes(3);
  });

  it("CA3 : chaque tentative est abandonnée après 10 s, puis reprise", async () => {
    const fetchFn = neverAnswering();
    const outcome = start(fetchFn);
    await vi.advanceTimersByTimeAsync(9_999);
    expect(fetchFn.mock.calls[0]![1]!.signal!.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchFn.mock.calls[0]![1]!.signal!.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(500);
    expect(fetchFn).toHaveBeenCalledTimes(2);
    await vi.runAllTimersAsync();
    expect(fetchFn).toHaveBeenCalledTimes(3);
    expect(outcome.error).toMatchObject({
      kind: "UNAVAILABLE",
      message: expect.stringContaining("10000 ms"),
    });
  });

  it.each([
    ["réseau coupé", networkDown],
    ["429 rate_limit_exceeded", () => refused(429, "rate_limit_exceeded")],
    ["500", () => refused(500, "application_error")],
    ["503", () => refused(503, "service_unavailable")],
    ["503 sans corps lisible", () => new Response("<html>", { status: 503 })],
    ["502", () => new Response("<html>", { status: 502 })],
    ["504", () => new Response("<html>", { status: 504 })],
    ["409 concurrent_idempotent_requests", () => refused(409, "concurrent_idempotent_requests")],
  ])("CA3, CA5 : %s, puis accepté, avec la même clé d'idempotence", async (_label, failure) => {
    const fetchFn = fetchPlaying(failure, accepted);
    expect(await run(fetchFn)).toEqual({ isSent: true });
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(headersOf(fetchFn, 1)["Idempotency-Key"]).toBe(headersOf(fetchFn, 0)["Idempotency-Key"]);
    expect(lines).toEqual([]);
  });

  it("CA3, CA5 : délai dépassé, puis accepté, avec la même clé d'idempotence", async () => {
    const silent = neverAnswering();
    let call = 0;
    const fetchFn = vi.fn<typeof fetch>((url, init) =>
      call++ === 0 ? silent(url, init) : Promise.resolve(accepted()),
    );
    expect(await run(fetchFn)).toEqual({ isSent: true });
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(headersOf(fetchFn, 1)["Idempotency-Key"]).toBe(headersOf(fetchFn, 0)["Idempotency-Key"]);
  });

  it("CA3, CA6 : 409 « en cours » jusqu'au bout → UNAVAILABLE après 3 tentatives", async () => {
    const fetchFn = fetchPlaying(() => refused(409, "concurrent_idempotent_requests"));
    expect((await runToError(fetchFn)).kind).toBe("UNAVAILABLE");
    expect(fetchFn).toHaveBeenCalledTimes(3);
  });

  it("CA5 : deux messages ont deux clés d'idempotence", async () => {
    const fetchFn = fetchPlaying(accepted);
    await run(fetchFn);
    await run(fetchFn);
    expect(headersOf(fetchFn, 1)["Idempotency-Key"]).not.toBe(headersOf(fetchFn, 0)["Idempotency-Key"]);
  });

  it("059-d, CA4 : la clé de l'appelant est transmise à chaque tentative et à chaque appel, jamais dans le corps", async () => {
    const fetchFn = fetchPlaying(networkDown, accepted);
    const sender = new ResendEmailSender({ apiKey: API_KEY, from: FROM, fetch: fetchFn });
    const withKey = { ...message, idempotencyKey: "0b8f1c2e-1111-4222-8333-944455556666" };
    const first = sender.send(withKey);
    await vi.runAllTimersAsync();
    await first;
    await sender.send(withKey);
    expect(fetchFn).toHaveBeenCalledTimes(3);
    for (const call of [0, 1, 2]) {
      expect(headersOf(fetchFn, call)["Idempotency-Key"]).toBe(withKey.idempotencyKey);
      expect(fetchFn.mock.calls[call]![1]!.body).not.toContain(withKey.idempotencyKey);
    }
  });

  it.each([
    ["2", 2_000],
    ["0", 0],
    ["3", 500],
    ["60", 500],
    ["Thu, 24 Dec 2026 10:00:00 GMT", 500],
    ["", 500],
  ])("CA3 : retry-after « %s » → nouvelle tentative après %i ms", async (retryAfter, expectedMs) => {
    const startedAt = Date.now();
    const calledAt: number[] = [];
    const fetchFn = vi.fn<typeof fetch>(async () => {
      calledAt.push(Date.now() - startedAt);
      return calledAt.length === 1
        ? refused(429, "rate_limit_exceeded", "", { "retry-after": retryAfter })
        : accepted();
    });
    await run(fetchFn);
    expect(calledAt).toEqual([0, expectedMs]);
  });

  it.each([
    [400, "validation_error", "REJECTED"],
    [401, "missing_api_key", "REJECTED"],
    [403, "validation_error", "REJECTED"],
    [422, "missing_required_field", "REJECTED"],
    [429, "daily_quota_exceeded", "QUOTA"],
    [429, "monthly_quota_exceeded", "QUOTA"],
    [429, undefined, "UNAVAILABLE"],
    [409, "invalid_idempotent_request", "REJECTED"],
    [409, undefined, "REJECTED"],
    [501, undefined, "UNAVAILABLE"],
  ])("CA4, CA6 : %i %s → %s, sans nouvelle tentative", async (status, name, kind) => {
    const fetchFn = fetchPlaying(() => refused(status, name));
    expect((await runToError(fetchFn)).kind).toBe(kind);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it("CA6 : 403 « seulement votre propre adresse » → SANDBOX_RECIPIENT, sans nouvelle tentative", async () => {
    const fetchFn = fetchPlaying(() => refused(403, "validation_error", SANDBOX_MESSAGE));
    const error = await runToError(fetchFn);
    expect(error.kind).toBe("SANDBOX_RECIPIENT");
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(error.message).not.toContain("titulaire");
  });

  it("CA7 : ni adresse complète, ni code, ni clé dans le journal ou dans l'erreur", async () => {
    const leaky = `${API_KEY} ${message.to} ${message.subject}`;
    const failures = [
      () => Promise.reject(new TypeError(leaky)),
      () => refused(422, "validation_error", leaky),
    ];
    for (const failure of failures) {
      const error = await runToError(fetchPlaying(failure));
      const everything = `${lines.join("\n")} ${error.message} ${error.stack} ${String(error.cause)}`;
      for (const secret of [API_KEY, "nadia.tazi", "482915"]) expect(everything).not.toContain(secret);
    }
    expect(lines).toEqual([
      "[e-mail] envoi impossible à n••••@example.com : UNAVAILABLE",
      "[e-mail] envoi impossible à n••••@example.com : REJECTED",
    ]);
  });

  it("CA7 : sans journal fourni, seule la ligne masquée part dans le journal d'erreurs du serveur", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const sender = new ResendEmailSender({
        apiKey: API_KEY,
        from: FROM,
        fetch: fetchPlaying(() => refused(401, "missing_api_key")),
      });
      await expect(sender.send(message)).rejects.toBeInstanceOf(EmailSendError);
      expect(consoleError.mock.calls).toEqual([["[e-mail] envoi impossible à n••••@example.com : REJECTED"]]);
    } finally {
      consoleError.mockRestore();
    }
  });

  it("CA8 : une adresse en .invalid est refusée sans appel réseau", async () => {
    const fetchFn = fetchPlaying(accepted);
    const error = await runToError(fetchFn, "u-0b8f1c2e-1111-4222-8333-944455556666@rendo.invalid");
    expect(error.kind).toBe("REJECTED");
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("refuse d'être créé sans clé ou sans expéditeur", () => {
    expect(() => new ResendEmailSender({ apiKey: "", from: FROM })).toThrow(/manquant/);
    expect(() => new ResendEmailSender({ apiKey: API_KEY, from: "" })).toThrow(/manquant/);
  });
});
