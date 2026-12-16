import { MESSAGES } from "@rdv/i18n";
import { describe, expect, it } from "vitest";
import { siteOrigin } from "../seo/site";
import { bookingLinkOf, displayedLinkOf, splitAroundLink, whatsAppShareUrl } from "./booking-link";

// Ticket 011 : lien de réservation de l'écran P4 et message partagé sur WhatsApp.

describe("bookingLinkOf", () => {
  it("construit l'adresse complète de la page C1 à partir de l'adresse du site (CA3)", () => {
    expect(bookingLinkOf(siteOrigin({ SITE_URL: "https://rendo.ma" }), "nadia-tazi")).toBe(
      "https://rendo.ma/nadia-tazi",
    );
    expect(
      bookingLinkOf(siteOrigin({ RENDER_EXTERNAL_URL: "https://rendo-recette.onrender.com/" }), "k"),
    ).toBe("https://rendo-recette.onrender.com/k");
  });

  it("ne double jamais la barre entre l'adresse et le lien", () => {
    expect(bookingLinkOf("https://rendo.ma/", "a")).toBe("https://rendo.ma/a");
  });
});

describe("displayedLinkOf", () => {
  it("retire « https:// » (ou « http:// ») de l'affichage seulement", () => {
    expect(displayedLinkOf("https://rendo.ma/nadia-tazi")).toBe("rendo.ma/nadia-tazi");
    expect(displayedLinkOf("http://localhost:3000/nadia")).toBe("localhost:3000/nadia");
  });
});

describe("whatsAppShareUrl", () => {
  it("ouvre wa.me avec le message entier encodé", () => {
    const message = "Bonjour, vous pouvez prendre rendez-vous ici\u00A0: https://rendo.ma/nadia-tazi";
    const url = new URL(whatsAppShareUrl(message));
    expect(url.origin + url.pathname).toBe("https://wa.me/");
    expect(url.searchParams.get("text")).toBe(message);
    expect(whatsAppShareUrl("a & b ? c#d")).toBe("https://wa.me/?text=a%20%26%20b%20%3F%20c%23d");
  });

  it("garde l'arabe intact", () => {
    const message = "مرحبًا، يمكنكم حجز موعد من هنا: https://rendo.ma/x";
    expect(new URL(whatsAppShareUrl(message)).searchParams.get("text")).toBe(message);
  });
});

describe("message prérempli (décision du PO du 2026-12-15)", () => {
  const link = "https://rendo.ma/nadia-tazi";
  const fill = (template: string) => template.split("{link}").join(link);

  it.each(["fr", "ar"] as const)("%s : le lien complet, avec https://, en dernier", (locale) => {
    const message = fill(MESSAGES[locale].proLink.shareMessage);
    expect(message.endsWith(` ${link}`)).toBe(true);
    expect(message.indexOf(link)).toBe(message.length - link.length);
  });

  it("textes exacts du ticket", () => {
    expect(fill(MESSAGES.fr.proLink.shareMessage)).toBe(
      "Bonjour, vous pouvez prendre rendez-vous ici\u00A0: https://rendo.ma/nadia-tazi",
    );
    expect(fill(MESSAGES.ar.proLink.shareMessage)).toBe(
      "مرحبًا، يمكنكم حجز موعد من هنا: https://rendo.ma/nadia-tazi",
    );
  });
});

describe("splitAroundLink", () => {
  it("isole le lien en fin de message", () => {
    expect(splitAroundLink("Bonjour : https://r.ma/a", "https://r.ma/a")).toEqual({
      before: "Bonjour : ",
      link: "https://r.ma/a",
      after: "",
    });
  });

  it("prend la dernière occurrence, et rend tout le message s'il n'y a pas de lien", () => {
    expect(splitAroundLink("x y x", "x")).toEqual({ before: "x y ", link: "x", after: "" });
    expect(splitAroundLink("sans lien", "https://r.ma/a")).toEqual({
      before: "sans lien",
      link: "",
      after: "",
    });
  });
});
