import { MESSAGES } from "@rdv/i18n";
import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { AgendaAppointmentItem, AgendaWeekGrid } from "../../../../../agenda/agenda-payload";
import { AgendaDayList } from "./agenda-day-list";
import { AgendaWeek } from "./agenda-week";

// Ticket 021-f, CA1 et CA3 : « Message en échec » sur la ligne (Jour, Semaine en liste) et dans la grille de la
// semaine (icône « ! » en tête du bloc, « message en échec » ajouté au nom lu). Rendu par le serveur, sans navigateur :
// le deuxième serveur des tests de bout en bout (interrupteur des messages allumé) n'a que l'affichage Jour.

function item(id: string, isMessageFailed: boolean): AgendaAppointmentItem {
  return {
    id,
    date: "2026-12-17",
    dayLabel: "jeudi 17 décembre",
    startTime: "16\u00a0h\u00a000",
    endTime: "17\u00a0h\u00a000",
    startMinute: 16 * 60,
    endMinute: 17 * 60,
    name: `Client ${id}`,
    mode: "VIDEO",
    status: "BOOKED",
    isPast: false,
    isNew: false,
    isVideoOpen: false,
    isMessageFailed,
  };
}

const week: AgendaWeekGrid = {
  startMinute: 8 * 60,
  endMinute: 20 * 60,
  hourHeightEm: 4,
  hours: [],
  days: [{ date: "2026-12-17", dayLabel: "jeudi 17 décembre", weekday: "jeu.", dayNumber: "17" }],
  columns: { echec: { column: 0, columnCount: 1 }, normal: { column: 0, columnCount: 1 } },
};

function render(locale: "fr" | "ar", children: React.ReactNode): string {
  const messages = MESSAGES[locale];
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="Africa/Casablanca">
      {children}
    </NextIntlClientProvider>,
  );
}

/** Extrait l'élément d'ouverture et le contenu du lien d'un rendez-vous. */
function linkOf(html: string, attribute: string, id: string): string {
  const start = html.indexOf(`${attribute}="${id}"`);
  expect(start).toBeGreaterThan(-1);
  return html.slice(start, html.indexOf("</a>", start));
}

describe("étiquette « Message en échec » de l'agenda", () => {
  it("ligne : mot et icône, et dans la phrase lue ; rien sur une ligne sans échec", () => {
    const html = render(
      "fr",
      <AgendaDayList appointments={[item("echec", true), item("normal", false)]} locale="fr" />,
    );
    const failed = linkOf(html, "data-appointment-id", "echec");
    expect(failed).toContain("data-message-failed");
    expect(failed).toContain(">Message en échec<");
    expect(failed).toMatch(/<span class="sr-only">[^<]*, message en échec<\/span>/);
    expect(linkOf(html, "data-appointment-id", "normal")).not.toContain("échec");
  });

  it("grille de la semaine : icône en tête du bloc, « message en échec » dans le nom lu", () => {
    const html = render(
      "fr",
      <AgendaWeek
        appointments={[item("echec", true), item("normal", false)]}
        week={week}
        today="2026-12-17"
        locale="fr"
        emptyCard={null}
      />,
    );
    const block = linkOf(html, "data-week-block", "echec");
    expect(block).toContain("data-message-failed");
    expect(block).toMatch(/<span class="sr-only">[^<]*, message en échec<\/span>/);
    expect(linkOf(html, "data-week-block", "normal")).not.toContain("data-message-failed");
  });

  it("arabe : le texte fixé par le PO", () => {
    const html = render("ar", <AgendaDayList appointments={[item("echec", true)]} locale="ar" />);
    expect(html).toContain(">فشل إرسال رسالة<");
    expect(html).toContain("، فشل إرسال رسالة</span>");
  });
});
