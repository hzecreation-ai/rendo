import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET } from "./route";

function visit(query: string) {
  return GET(new NextRequest(`http://localhost/langue${query}`));
}

describe("lien de langue", () => {
  it("retient l'arabe et renvoie à la page d'origine", () => {
    const response = visit("?vers=ar&retour=%2Fexemples%2Felements-de-base");
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/exemples/elements-de-base");
    const cookie = response.cookies.get("NEXT_LOCALE");
    expect(cookie?.value).toBe("ar");
    expect(cookie?.path).toBe("/");
    expect(cookie?.maxAge).toBe(31_536_000);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("ne retient pas une langue inconnue", () => {
    const response = visit("?vers=en&retour=/");
    expect(response.cookies.get("NEXT_LOCALE")).toBeUndefined();
    expect(response.headers.get("location")).toBe("/");
  });

  it("ne renvoie jamais vers un autre site", () => {
    const response = visit("?vers=fr&retour=%2F%2Fexemple.com");
    expect(response.headers.get("location")).toBe("/");
    expect(response.cookies.get("NEXT_LOCALE")?.value).toBe("fr");
  });
});
