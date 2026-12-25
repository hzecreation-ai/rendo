import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { InfoIcon } from "../components/ui/icons";
import { buildOfflinePageHtml, escapeHtml, loadOfflinePageTexts } from "./offline-page";

// Ticket 023 : page « hors ligne » (maquette `site-installable.md`, critères 2, 4 et 5 ; textes du PO).
const texts = loadOfflinePageTexts();
const html = buildOfflinePageHtml(texts);

/** Contenu d'une section de langue. */
function section(locale: "fr" | "ar"): string {
  const match = new RegExp(`<section[^>]*lang="${locale}"[^>]*>([\\s\\S]*?)</section>`).exec(html);
  if (!match) throw new Error(`section ${locale} introuvable`);
  return match[0];
}

describe("page « hors ligne » (ticket 023)", () => {
  it("textes exacts du PO, tirés des fichiers de traduction", () => {
    expect(texts.pageTitle).toBe("Hors ligne · غير متصل — Rendo");
    expect(texts.productName).toBe("Rendo");
    expect(texts.blocks.fr).toEqual({
      title: "Pas de connexion internet",
      body: "Cette page a besoin d'internet pour s'afficher. Vérifiez votre Wi-Fi ou vos données mobiles.",
      auto: "Elle s'ouvrira toute seule quand la connexion reviendra.",
      retry: "Réessayer",
      retrying: "Nouvel essai…",
      stillOffline: "Toujours pas de connexion. Réessayez dans un instant.",
      unreachableTitle: "Rendo ne répond pas pour le moment",
      unreachableBody:
        "Cette page n'a pas pu s'afficher. Réessayez dans un instant. Si d'autres sites ne s'ouvrent pas non plus, vérifiez votre connexion.",
      stillUnreachable: "Toujours pas de réponse. Réessayez dans un instant.",
    });
    expect(texts.unreachablePageTitle).toBe("Page indisponible · الصفحة غير متاحة — Rendo");
    expect(texts.blocks.ar).toMatchObject({
      unreachableTitle: "لا يستجيب Rendo حاليًا",
      unreachableBody:
        "تعذّر عرض هذه الصفحة. أعيدوا المحاولة بعد قليل. إذا كانت مواقع أخرى لا تُفتح أيضًا، فتحقّقوا من الاتصال بالإنترنت.",
      stillUnreachable: "لا توجد استجابة بعد. أعيدوا المحاولة بعد قليل.",
    });
    expect(texts.blocks.ar.title).toBe("لا يوجد اتصال بالإنترنت");
    expect(texts.blocks.ar.retry).toBe("إعادة المحاولة");
  });

  it("document complet, français, identité du produit, jamais indexé", () => {
    expect(html.startsWith("<!doctype html>")).toBe(true);
    expect(html).toContain('<html lang="fr" dir="ltr">');
    expect(html).toContain('<body data-theme="brand">');
    expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(html).toContain('<meta name="theme-color" content="#f6f1e9">');
    expect(html).toContain('<meta name="color-scheme" content="light">');
    expect(html).toContain("<title>Hors ligne · غير متصل — Rendo</title>");
  });

  it("français puis arabe : h1 puis h2, un bouton et une zone d'état par langue (CA4)", () => {
    const fr = section("fr");
    const ar = section("ar");
    expect(html.indexOf(fr)).toBeLessThan(html.indexOf(ar));
    expect(fr).toMatch(
      /<h1 class="title" id="offline-title-fr"><span data-when="offline">Pas de connexion internet<\/span><span data-when="unreachable">Rendo ne répond pas pour le moment<\/span><\/h1>/,
    );
    expect(fr).toContain('aria-labelledby="offline-title-fr"');
    expect(ar).toContain('dir="rtl"');
    expect(ar).toMatch(
      /<h2 class="title" id="offline-title-ar"><span data-when="offline">لا يوجد اتصال بالإنترنت<\/span>/,
    );
    for (const [block, locale] of [
      [fr, "fr"],
      [ar, "ar"],
    ] as const) {
      expect(block.match(/<button /g)).toHaveLength(1);
      expect(block).toContain(`<div class="status" id="offline-status-${locale}" role="status"`);
      expect(block).toContain(`data-status-id="offline-status-${locale}"`);
    }
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
  });

  it("« Wi-Fi » et « Rendo » isolés dans les phrases arabes", () => {
    expect(section("ar")).toContain('<span data-when="unreachable">لا يستجيب <bdi>Rendo</bdi> حاليًا</span>');
    expect(section("ar")).toContain("تحقّقوا من شبكة <bdi>Wi-Fi</bdi> أو من بيانات الهاتف.");
    expect(section("fr")).not.toContain("<bdi>");
  });

  it("textes des états dans les attributs du bouton, échappés", () => {
    expect(section("fr")).toContain('data-retrying="Nouvel essai…"');
    expect(section("fr")).toContain(
      'data-still-offline="Toujours pas de connexion. Réessayez dans un instant."',
    );
    expect(section("fr")).toContain("Cette page a besoin d&#39;internet");
    expect(escapeHtml(`<a href="x">l'été & co</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;l&#39;été &amp; co&lt;/a&gt;",
    );
  });

  it("logo non cliquable et dessin cachés au lecteur d'écran ; le nom reste lisible par la machine", () => {
    expect(html).not.toMatch(/<a[\s>]/);
    expect(html).toContain('<span class="sr-only">Rendo</span>');
    const markup = html.slice(html.indexOf("<body"), html.lastIndexOf("<script>"));
    const svgs = markup.match(/<svg[^>]*>/g) ?? [];
    expect(svgs.length).toBeGreaterThanOrEqual(3);
    for (const svg of svgs) expect(svg).toContain('aria-hidden="true"');
  });

  it("aucune ressource externe ni police téléchargée (critère 2)", () => {
    expect(html).not.toMatch(/\b(src|href)=/);
    expect(html).not.toMatch(/url\(/);
    expect(html).not.toMatch(/@font-face|@import/);
    expect(html).not.toMatch(/https?:\/\//);
  });

  it("« Réessayer » interroge /hors-ligne sans cache, avant de recharger (critère 5)", () => {
    expect(html).toContain('fetch("/hors-ligne", { method: "HEAD", cache: "no-store" })');
    expect(html).toContain('window.addEventListener("online", reload)');
    expect(html).toContain("location.reload()");
    expect(html).not.toMatch(/\bcaches\b|localStorage|sessionStorage|indexedDB/);
  });

  it("BUG-052 : le cas est choisi avant le corps de la page (aucun clignotement)", () => {
    const script = html.indexOf("function showCurrentState");
    expect(script).toBeGreaterThan(html.indexOf("<title>"));
    expect(script).toBeLessThan(html.indexOf("</head>"));
  });

  /** Fait tourner le script de l'en-tête dans un faux navigateur. */
  function stateAtOpening(onLine: boolean) {
    const head = html.slice(0, html.indexOf("</head>"));
    const script = head.slice(head.indexOf("<script>") + "<script>".length, head.lastIndexOf("</script>"));
    const attributes = new Map<string, string>();
    const document = {
      title: texts.pageTitle,
      documentElement: { setAttribute: (name: string, value: string) => attributes.set(name, value) },
    };
    new Function("navigator", "document", script)({ onLine }, document);
    return { state: attributes.get("data-state"), title: document.title };
  }

  it("BUG-052 : connecté mais page non chargée → « injoignable » ; hors connexion → textes actuels", () => {
    expect(stateAtOpening(true)).toEqual({ state: "unreachable", title: texts.unreachablePageTitle });
    expect(stateAtOpening(false)).toEqual({ state: "offline", title: texts.pageTitle });
  });

  it("BUG-052 : l'encadré du cas « injoignable » reprend le dessin d'`InfoIcon`", () => {
    const shapes = (svg: string) =>
      (svg.match(/<(circle|path)[^>]*/g) ?? []).map((tag) => tag.replace(/\/$/, ""));
    const infoIcon = shapes(renderToStaticMarkup(createElement(InfoIcon)));
    expect(infoIcon).toHaveLength(2);
    const script = html.slice(html.lastIndexOf("<script>")).replaceAll('\\"', '"');
    for (const shape of infoIcon) expect(script).toContain(shape);
  });
});
