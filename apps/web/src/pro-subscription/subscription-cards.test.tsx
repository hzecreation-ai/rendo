import { getSubscriptionStatus } from "@rdv/domain";
import { type AppLocale, MESSAGES } from "@rdv/i18n";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SubscriptionCards } from "./subscription-cards";
import { getSubscriptionView } from "./subscription-view";

// Ticket 059-j (revue + QA) : adresse de contact absente (`CONTACT_EMAIL` non réglé) ou très longue. Les serveurs des
// tests de bout en bout ont tous une adresse : ce cas ne se voit qu'ici.

const current = vi.hoisted((): { locale: "fr" | "ar" } => ({ locale: "fr" }));
vi.mock("next-intl/server", async () => {
  const { createTranslator } = await import("next-intl");
  return {
    getTranslations: async (namespace: string) =>
      createTranslator({
        locale: current.locale,
        messages: MESSAGES[current.locale],
        namespace: namespace as "proSubscription",
      }),
  };
});

const EMAIL = "nadia@example.com";
const day = (isoDay: string) => Date.parse(`${isoDay}T00:00:00Z`);

/** Balisage des cartes ; compte créé le 5 janvier 2027, payé sans visio le 20 si `isPaid`. */
async function htmlOf(
  locale: AppLocale,
  isoDay: string,
  contact: string | null,
  { isPaid = false, isManuallySuspended = false } = {},
) {
  current.locale = locale;
  const now = new Date(`${isoDay}T12:00:00Z`);
  const received = new Date("2027-01-20T12:00:00Z");
  const status = getSubscriptionStatus(
    {
      profileCreatedAt: new Date("2027-01-05T12:00:00Z"),
      startsOn: day("2026-12-01"),
      entries: isPaid
        ? [
            {
              id: "entry-1",
              number: 1,
              kind: "PAYMENT",
              plan: "WITHOUT_VIDEO",
              months: 1,
              receivedOn: day("2027-01-20"),
              recordedAt: received,
              voidedAt: null,
            },
          ]
        : [],
      isManuallySuspended,
      isDeletionRequested: false,
    },
    now,
  );
  const view = getSubscriptionView(status, true, now)!;
  return renderToStaticMarkup(
    await SubscriptionCards({ view, addresses: { contact, email: EMAIL }, locale }),
  );
}

const paragraphs = (html: string) =>
  [...html.matchAll(/<p[^>]*>(.*?)<\/p>/g)].map((match) => match[1]!.replace(/<[^>]+>/g, ""));

describe("adresses de « Votre abonnement »", () => {
  it.each(["fr", "ar"] as const)(
    "%s : sans adresse de contact, seules les phrases qui la citent disparaissent",
    async (locale) => {
      for (const [isoDay, options, removed] of [
        ["2027-01-10", {}, 1],
        ["2027-02-10", { isPaid: true }, 2],
        ["2027-02-10", { isManuallySuspended: true }, 1],
      ] as const) {
        const full = paragraphs(await htmlOf(locale, isoDay, "contact@example.invalid", options));
        const without = paragraphs(await htmlOf(locale, isoDay, null, options));
        expect(without).toEqual(full.filter((text) => !text.includes("contact@example.invalid")));
        expect(full.length - without.length).toBe(removed);
        expect(without.join(" ")).not.toMatch(/null|undefined|\{/);
        expect(without.every((text) => text.trim() !== "")).toBe(true);
      }
    },
  );

  it("adresse très longue : entière, en texte de gauche à droite, jamais un lien", async () => {
    const contact = `${"service-des-abonnements.".repeat(2)}rendo@${"sous-domaine-tres-long.".repeat(4)}example.com`;
    for (const locale of ["fr", "ar"] as const) {
      const html = await htmlOf(locale, "2027-02-10", contact, { isPaid: true });
      expect(html.split(`<bdi dir="ltr">${contact}</bdi>`)).toHaveLength(3);
      expect(html).not.toMatch(/<a |<button|mailto:/);
    }
  });
});
