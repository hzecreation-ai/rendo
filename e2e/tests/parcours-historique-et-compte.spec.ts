import { expect, type Page } from "@playwright/test";
import {
  allOn,
  appointmentRow,
  book,
  dayIn,
  EVERY_DAY,
  letTimePass,
  newClientPhone,
  nextMessage,
  openAgendaDay,
  openOtherPerson,
  signInReadyProfessional,
  startingWith,
  test,
  textOf,
  useLocale,
} from "./helpers/all-on";
import { readWhatsAppCode, waitForCodeStep, whatsAppMessagesTo } from "./helpers/client-login";
import { createBookableProfessional, readAppointmentStatus } from "./helpers/database";
import { LOGIN_PATH, useOwnClientIp } from "./helpers/pro-login";
import { singleThemeOf } from "./support/page-checks";

// Ticket 029-a : parcours complets du point 6 (historique par client et nombre de rendez-vous), du compte client (chez
// deux professionnels, puis supprimé), du thème et de la page « Confidentialité ». Cinquième serveur, tout allumé.

test.describe.configure({ timeout: 180_000 });

/** Thème de la page, une fois la navigation finie. */
async function expectTheme(page: Page, theme: "clay" | "ink" | "brand") {
  await expect(async () => expect(await singleThemeOf(page)).toBe(theme)).toPass({ timeout: 10_000 });
}

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

for (const [locale, project] of [
  ["fr", "chromium-desktop"],
  ["ar", "webkit-phone"],
] as const) {
  test(
    `${locale} : point 6, trois réservations d'un même client : nombres, fiche et historique du professionnel`,
    allOn(project),
    async ({ page: pro, browser, baseURL, isMobile }) => {
      const t = textOf(locale);
      const { slug } = await signInReadyProfessional(pro, { baseURL, locale, name: "Nadia Tazi" });
      const other = await openOtherPerson(browser, { baseURL, isMobile, locale });
      const phone = newClientPhone();
      const booking = { slug, phone, locale };
      const first = await book(other.page, {
        ...booking,
        day: dayIn(2),
        time: "09:00",
        name: "Salma Bennani",
      });
      // Même numéro, autre nom (elle réserve pour son fils) : une seule fiche.
      const second = await book(other.page, { ...booking, day: dayIn(3), time: "10:00", name: "Adam" });
      const third = await book(other.page, {
        ...booking,
        day: dayIn(4),
        time: "14:00",
        name: "Salma Bennani",
      });

      // Le premier a eu lieu ; le professionnel annule le troisième.
      letTimePass(first, { startsInMin: -90 });
      await pro.goto(`/pro/rendez-vous/${third}`);
      const cancel = pro.getByRole("link", { name: t("proAppointment", "cancel"), exact: true });
      await expect(cancel).toHaveAttribute("data-hydrated", "");
      await cancel.click();
      await pro.getByRole("button", { name: t("proAppointment", "cancelConfirm.yes"), exact: true }).click();
      await expect(pro).toHaveURL(/\?issue=done$/);

      await pro.goto("/pro");
      await pro
        .getByRole("navigation", { name: t("proNav", "label") })
        .getByRole("link", { name: t("proNav", "clients") })
        .first()
        .click();
      await expect(pro).toHaveURL(/\/pro\/clients$/);
      await expect(pro.locator("[data-period=allTime] [data-total]")).toHaveText("2");
      const rows = pro.locator("#p7-list [data-list-row]");
      await expect(rows).toHaveCount(1);
      await expect(rows).toContainText("Salma Bennani");
      await rows.click();

      await expect(pro.getByRole("heading", { level: 1 })).toHaveText("Salma Bennani");
      const upcoming = pro.getByRole("region", { name: t("proClient", "upcoming.title"), exact: true });
      const history = pro.getByRole("region", { name: t("proClient", "history.title"), exact: true });
      await expect(upcoming.locator(`[data-appointment-id="${second}"]`)).toBeVisible();
      await expect(upcoming.locator(`[data-appointment-id="${second}"]`)).toContainText("Adam");
      await expect(history.locator(`[data-appointment-id="${first}"]`)).toBeVisible();
      await expect(pro.locator(`main [data-appointment-id="${third}"]`)).toContainText(
        t("proAgenda", "status.cancelledByPro"),
      );
      await other.context.close();
    },
  );
}

for (const [locale, project] of [
  ["fr", "webkit-phone"],
  ["ar", "chromium-desktop"],
] as const) {
  test(
    `${locale} : compte client chez deux professionnels, confirmation, puis suppression sans toucher aux rendez-vous`,
    allOn(project),
    async ({ page: client, context, browser, baseURL, isMobile }) => {
      const t = textOf(locale);
      const other = await openOtherPerson(browser, { baseURL, isMobile, locale });
      const pro = other.page;
      const nadia = await signInReadyProfessional(pro, { baseURL, locale, name: "Nadia Tazi" });
      const karimSlug = `${nadia.slug}-2`;
      createBookableProfessional({ slug: karimSlug, displayName: "Karim Alaoui", ranges: EVERY_DAY });

      // Le client réserve chez les deux, sans compte, puis crée son compte depuis la confirmation.
      await useLocale(context, baseURL, locale);
      const phone = newClientPhone();
      const booking = { name: "Youssef El Idrissi", phone, locale, day: dayIn(3) };
      const withKarim = await book(client, { ...booking, slug: karimSlug, time: "14:00" });
      const withNadia = await book(client, { ...booking, slug: nadia.slug, time: "10:00" });
      await client.getByRole("button", { name: t("booking", "done.createAccount"), exact: true }).click();
      await expect(client).toHaveURL(/\/connexion\?retour=/, { timeout: 15_000 });
      await client.getByRole("button", { name: t("authCode", "sendWhatsApp"), exact: true }).click();
      await waitForCodeStep(client, t("authCode", "title"));
      await client.getByLabel(t("authCode", "label")).fill(await readWhatsAppCode(phone));
      await client.getByRole("button", { name: t("authCode", "submit"), exact: true }).click();
      await expect(client).toHaveURL(/\/mes-rendez-vous$/, { timeout: 15_000 });
      await expect(appointmentRow(client, withNadia)).toContainText("Nadia Tazi");
      await expect(appointmentRow(client, withKarim)).toContainText("Karim Alaoui");

      // Il confirme depuis son compte ; la professionnelle le voit.
      await appointmentRow(client, withNadia).click();
      await expect(client.locator("[data-hydrated]").first()).toBeAttached();
      await client.getByRole("button", { name: t("clientAppointment", "confirm"), exact: true }).click();
      await expect(
        client.getByRole("status").filter({ hasText: t("clientAppointment", "confirmed") }),
      ).toBeVisible();
      await openAgendaDay(pro, booking.day);
      await expect(appointmentRow(pro, withNadia)).toContainText(t("proAgenda", "status.confirmed"));

      // Il supprime son compte : ses rendez-vous restent, et le rappel part comme prévu.
      await client.goto("/mes-rendez-vous");
      await client.getByRole("link", { name: t("clientAppointments", "deleteAccount"), exact: true }).click();
      await client
        .getByRole("button", { name: t("clientAppointments", "deleteConfirm.yes"), exact: true })
        .click();
      await expect(client).toHaveURL(/\/compte-supprime$/);
      await client.goto("/mes-rendez-vous");
      await expect(client).toHaveURL(/\/connexion\?retour=/);
      expect(readAppointmentStatus(withNadia)).toBe("CONFIRMED");
      expect(readAppointmentStatus(withKarim)).toBe("BOOKED");
      const codes = whatsAppMessagesTo(phone).length;
      letTimePass(withNadia, { reminder: "DAY_BEFORE" });
      const reminder = await nextMessage(phone, 1);
      expect(whatsAppMessagesTo(phone)).toHaveLength(codes + 1);
      await client.goto(`/rdv/${reminder.bodyVariables.manage_token}`);
      await expect(client.locator("main")).toContainText(t("clientAppointment", "status.confirmed"));
      await other.context.close();
    },
  );
}

for (const [locale, project] of [
  ["fr", "chromium-phone"],
  ["ar", "webkit-desktop"],
] as const) {
  test(
    `${locale} : thème choisi par le professionnel, vu par son client jusqu'au lien du rappel ; confidentialité`,
    allOn(project),
    async ({ page: pro, browser, baseURL, isMobile }) => {
      const t = textOf(locale);
      const { slug } = await signInReadyProfessional(pro, { baseURL, locale, name: "Nadia Tazi" });
      await pro.goto("/pro/reglages");
      await expectTheme(pro, "clay");
      await pro
        .locator("main")
        .getByRole("link", { name: startingWith(t("proSettings", "theme.label")) })
        .click();
      await expect(pro).toHaveURL(/\/pro\/reglages\/theme$/);
      const ink = pro.getByRole("radio", { name: startingWith(t("proTheme", "name.ink")) });
      await pro.locator("label").filter({ has: ink }).click();
      const apply = pro.getByRole("button", { name: t("proTheme", "apply"), exact: true });
      await apply.click();
      await expect(
        pro.getByText(t("proTheme", "applied", { name: t("proTheme", "name.ink") })),
      ).toBeVisible();
      await expectTheme(pro, "ink");

      // Le client : même thème sur la page du lien, les coordonnées, la confirmation, puis le lien du rappel.
      const other = await openOtherPerson(browser, { baseURL, isMobile, locale });
      const client = other.page;
      const day = dayIn(3);
      await client.goto(`/${slug}?jour=${day}`);
      await expectTheme(client, "ink");

      // « Confidentialité » depuis les coordonnées : identité du produit, destinataires de tout ce qui est allumé.
      await client.goto(`/${slug}/reserver?creneau=${day}T14:00Z`);
      await expectTheme(client, "ink");
      await client
        .locator("main")
        .getByRole("link", { name: t("common", "privacy"), exact: true })
        .click();
      await expect(client).toHaveURL(/\/confidentialite/);
      await expect(client.getByRole("heading", { level: 1 })).toBeVisible();
      await expectTheme(client, "brand");
      for (const recipient of ["meta", "livekit"]) {
        await expect(client.locator("main")).toContainText(
          t("privacy", `section.recipients.${recipient}.name`),
        );
      }

      const phone = newClientPhone();
      const id = await book(client, { slug, day, time: "14:00", name: "Salma Bennani", phone, locale });
      await expectTheme(client, "ink");
      letTimePass(id, { reminder: "DAY_BEFORE" });
      const reminder = await nextMessage(phone, 1);
      await client.goto(`/rdv/${reminder.bodyVariables.manage_token}`);
      await expectTheme(client, "ink");

      // Les pages du produit gardent leur identité.
      for (const path of [LOGIN_PATH, "/connexion"]) {
        await client.goto(path);
        await expectTheme(client, "brand");
      }
      await other.context.close();
    },
  );
}
