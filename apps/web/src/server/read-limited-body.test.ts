import { describe, expect, it } from "vitest";
import { readLimitedBody } from "./read-limited-body";

// BUG-017 : lecture bornée du corps des webhooks, sans tout charger en mémoire.
const LIMIT = 1024;

/** Flux envoyé par morceaux, sans `Content-Length` (« chunked ») ; compte les morceaux réellement tirés. */
function chunkedRequest(chunkCount: number, chunkSize: number) {
  let pulled = 0;
  let isCancelled = false;
  const stream = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        if (pulled === chunkCount) {
          controller.close();
          return;
        }
        pulled += 1;
        controller.enqueue(new Uint8Array(chunkSize).fill(97));
      },
      cancel() {
        isCancelled = true;
      },
    },
    // Aucun morceau tiré d'avance : seul ce que le lecteur demande est produit.
    { highWaterMark: 0 },
  );
  const request = new Request("http://localhost/webhook", {
    method: "POST",
    body: stream,
    duplex: "half",
  } as RequestInit & { duplex: "half" });
  return { request, pulledCount: () => pulled, isCancelled: () => isCancelled };
}

describe("lecture bornée du corps d'une requête", () => {
  it("corps sous la borne : rendu en octets, tels que reçus (BOM et octets non UTF-8 compris)", async () => {
    const sent = new Uint8Array([0xef, 0xbb, 0xbf, 0x7b, 0xff, 0x7d]);
    const result = await readLimitedBody(
      new Request("http://localhost/", { method: "POST", body: sent }),
      LIMIT,
    );
    expect(result).toEqual({ ok: true, bytes: sent });
  });

  it("corps exactement à la borne : accepté", async () => {
    const result = await readLimitedBody(
      new Request("http://localhost/", { method: "POST", body: "a".repeat(LIMIT) }),
      LIMIT,
    );
    expect(result.ok && result.bytes.byteLength).toBe(LIMIT);
  });

  it("un octet de trop : refusé", async () => {
    const result = await readLimitedBody(
      new Request("http://localhost/", { method: "POST", body: "a".repeat(LIMIT + 1) }),
      LIMIT,
    );
    expect(result).toEqual({ ok: false, reason: "TOO_LARGE" });
  });

  it("Content-Length annoncé au-delà de la borne : refusé sans lire le flux", async () => {
    const { request, pulledCount } = chunkedRequest(1, 10);
    request.headers.set("content-length", String(LIMIT + 1));
    expect(await readLimitedBody(request, LIMIT)).toEqual({ ok: false, reason: "TOO_LARGE" });
    expect(pulledCount()).toBe(0);
  });

  it("envoi par morceaux sans Content-Length au-delà de la borne : refusé, la lecture s'arrête tôt", async () => {
    const { request, pulledCount } = chunkedRequest(1000, 512);
    expect(request.headers.get("content-length")).toBeNull();
    expect(await readLimitedBody(request, LIMIT)).toEqual({ ok: false, reason: "TOO_LARGE" });
    // 3 morceaux de 512 suffisent à dépasser 1 024 octets ; le flux ne doit pas être lu jusqu'au bout.
    expect(pulledCount()).toBeLessThan(10);
  });

  it("Content-Length menteur (petit annoncé, gros envoyé) : refusé, la lecture s'arrête à la borne", async () => {
    const { request, pulledCount } = chunkedRequest(1000, 512);
    request.headers.set("content-length", "10");
    expect(await readLimitedBody(request, LIMIT)).toEqual({ ok: false, reason: "TOO_LARGE" });
    expect(pulledCount()).toBe(3);
  });

  it("borne dépassée : le flux est annulé (la source est prévenue)", async () => {
    const { request, isCancelled } = chunkedRequest(1000, 512);
    expect(await readLimitedBody(request, LIMIT)).toEqual({ ok: false, reason: "TOO_LARGE" });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(isCancelled()).toBe(true);
  });

  it("Content-Length illisible (négatif, texte) : ignoré, la lecture bornée décide", async () => {
    for (const declared of ["-5", "abc", "1e9"]) {
      const { request } = chunkedRequest(1000, 512);
      request.headers.set("content-length", declared);
      expect(await readLimitedBody(request, LIMIT)).toEqual({ ok: false, reason: "TOO_LARGE" });
    }
  });

  it("envoi par morceaux sous la borne : morceaux réassemblés", async () => {
    const { request } = chunkedRequest(2, 300);
    const result = await readLimitedBody(request, LIMIT);
    expect(result.ok && result.bytes.byteLength).toBe(600);
  });

  it("sans corps : zéro octet", async () => {
    const result = await readLimitedBody(new Request("http://localhost/", { method: "POST" }), LIMIT);
    expect(result).toEqual({ ok: true, bytes: new Uint8Array(0) });
  });
});
