import { expect, type Page } from "@playwright/test";
import {
  allOn,
  appointmentIdAt,
  appointmentRow,
  book,
  dayIn,
  expectMessageMoment,
  fillBooking,
  letTimePass,
  newClientPhone,
  nextMessage,
  openAgendaDay,
  openOtherPerson,
  refreshAgenda,
  signInReadyProfessional,
  slotLink,
  startingWith,
  test,
  textOf,
} from "./helpers/all-on";
import { readWhatsAppCode, waitForCodeStep, waitForHydratedField } from "./helpers/client-login";
import { readJson, uniqueMobile } from "./helpers/database";
import { readLoginCode, uniqueEmail, useOwnClientIp } from "./helpers/pro-login";
import { installFakePush, waitForPush } from "./helpers/push";

// Ticket 029-a : parcours complets des points 1 à 3 du périmètre (compte et créneaux, lien, réservation sans compte vue
// aussitôt par le professionnel), de la notification et des modes par plage. Cinquième serveur, tous les interrupteurs
// allumés. Ce que les écrans disent exactement est vérifié par leurs propres specs (`docs/tests.md`, 7.75).

test.describe.configure({ timeout: 180_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

/** Réseau lent : chaque requête de la page attend un peu (Chromium et WebKit). */
async function slowDown(page: Page, delayMs: number) {
  await page.route("**/*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    await route.continue();
  });
}

for (const [locale, project] of [
  ["fr", "chromium-desktop"],
  ["ar", "webkit-phone"],
] as const) {
  test(
    `${locale} : points 1 à 3, de la page de présentation au rendez-vous dans l'agenda, avec la notification`,
    allOn(project),
    async ({ page, browser, baseURL, isMobile }) => {
      const t = textOf(locale);
      const proName = locale === "fr" ? "Nadia Tazi" : "نادية التازي";
      const clientName = locale === "fr" ? "Youssef El Idrissi" : "يوسف الإدريسي";
      const { endpoint } = await installFakePush(page);

      // Point 1 : le professionnel crée son compte depuis la page de présentation.
      await page.goto(locale === "ar" ? "/ar" : "/");
      await page
        .getByRole("main")
        .getByRole("link", { name: t("landing", "cta.createAccount") })
        .first()
        .click();
      await expect(page.getByRole("heading", { level: 1, name: t("proLogin", "title") })).toBeVisible();
      const email = uniqueEmail();
      await page.getByLabel(t("authCode", "emailLabel")).fill(email);
      await page.getByRole("button", { name: t("authCode", "sendEmail"), exact: true }).click();
      await page.getByLabel(t("authCode", "label")).fill(await readLoginCode(email));
      await page.getByRole("button", { name: t("authCode", "submit"), exact: true }).click();

      // Son profil et son numéro, prouvé par un code WhatsApp.
      await expect(page).toHaveURL(/\/pro\/profil$/);
      const phone = uniqueMobile();
      const nameField = page.getByLabel(t("proProfile", "nameLabel"), { exact: true });
      await waitForHydratedField(nameField);
      await nameField.fill(proName);
      await page.getByLabel(t("proProfile", "phoneLabel")).fill(phone);
      await page.getByRole("button", { name: t("proProfile", "continue"), exact: true }).click();
      await waitForCodeStep(page, t("authCode", "confirmPhoneTitle"));
      await page.getByLabel(t("authCode", "label")).fill(await readWhatsAppCode(phone));
      await page.getByRole("button", { name: t("authCode", "submit"), exact: true }).click();

      // Ses créneaux, en deux gestes.
      await expect(page).toHaveURL(/\/pro\/creneaux$/);
      await page
        .getByRole("checkbox", { name: startingWith(t("proSlots", "preset.weekdayDaytime.label")) })
        .check();
      await page.getByRole("button", { name: t("proSlots", "save"), exact: true }).click();
      await expect(page).toHaveURL(/\/pro$/);

      // Point 2 : son lien de réservation, ouvert depuis l'agenda.
      await page.getByRole("link", { name: t("proAgenda", "openLink"), exact: true }).click();
      await expect(page).toHaveURL(/\/pro\/lien$/);
      const shownLink = (await page.locator("#pro-link-url").innerText()).trim();
      const link = `http://${shownLink}`;
      expect(link.startsWith(`${baseURL}/`)).toBe(true);
      const slug = link.slice(baseURL!.length + 1);

      // Il active les notifications sur cet appareil, puis garde son agenda ouvert au jour voulu.
      await page.goto("/pro/reglages/notifications");
      await page.getByRole("button", { name: t("proSettings", "notifications.enable"), exact: true }).click();
      await expect(
        page.getByRole("status").filter({ hasText: t("proSettings", "notifications.enabled") }),
      ).toBeVisible();
      const day = dayIn(2, { isWeekday: true });
      await openAgendaDay(page, day);
      await expect(page.locator("[data-appointment-id]")).toHaveCount(0);

      // Point 3 : le client ouvre ce lien et réserve sans compte, sur un réseau lent qui se coupe à l'envoi.
      const other = await openOtherPerson(browser, { baseURL, isMobile, locale });
      const client = other.page;
      await slowDown(client, 150);
      const clientPhone = newClientPhone();
      await client.goto(link);
      await expect(client.getByRole("heading", { level: 1 })).toHaveText(t("booking", "chooseSlot.title"));
      await fillBooking(client, { slug, day, time: "10:00", name: clientName, phone: clientPhone, locale });
      const submit = client.getByRole("button", { name: t("booking", "details.submit"), exact: true });
      await other.context.setOffline(true);
      await submit.click();
      await expect(client.getByText(t("common", "offline"))).toBeVisible();
      await expect(client).toHaveURL(/\/reserver\?creneau=/);
      await other.context.setOffline(false);
      await submit.click();
      await expect(client).toHaveURL(`/${slug}/merci`, { timeout: 30_000 });
      await expect(client.getByRole("heading", { level: 1, name: t("booking", "done.title") })).toBeVisible();

      // Le professionnel le voit aussitôt, sans recharger, et reçoit une seule notification, sans numéro.
      const appointmentId = appointmentIdAt(slug, day, "10:00");
      await refreshAgenda(page);
      await expect(appointmentRow(page, appointmentId)).toContainText(clientName);
      await expect(appointmentRow(page, appointmentId)).toContainText(t("proAgenda", "new"));
      const push = await waitForPush(endpoint);
      expect(push.message).toMatchObject({
        title: t("push", "booked.title"),
        url: `/pro/rendez-vous/${appointmentId}`,
        lang: locale,
      });
      expect(push.message.body).toContain(clientName);
      expect(JSON.stringify(push)).not.toContain(clientPhone.slice(4));
      expect(
        readJson<number>(
          `SELECT count(*)::int FROM "Appointment" a JOIN "Professional" p ON p."id" = a."professionalId" WHERE p."slug" = '${slug}'`,
        ),
        "un seul rendez-vous malgré la coupure",
      ).toBe(1);

      // Les affichages « Semaine » et « Mois » sont là (interrupteur de l'agenda allumé).
      await page
        .getByRole("link", { name: t("proAgenda", "view.week"), exact: true })
        .first()
        .click();
      await expect(page).toHaveURL(/view=week/);
      await expect(page.locator("main")).toContainText(clientName);
      await other.context.close();
    },
  );
}

for (const [locale, project] of [
  ["fr", "webkit-phone"],
  ["ar", "chromium-desktop"],
] as const) {
  test(
    `${locale} : visio et sur place par plage, des créneaux du professionnel au rappel du client`,
    allOn(project),
    async ({ page, browser, baseURL, isMobile }) => {
      const t = textOf(locale);
      const professional = await signInReadyProfessional(page, { baseURL, locale, name: "Nadia Tazi" });
      const day = dayIn(3);

      // Le professionnel inverse les modes de ce jour : le matin sur place, l'après-midi en visio.
      await page.goto("/pro/reglages/creneaux");
      const inPerson = t("proSlots", "mode.inPerson");
      const modes = page
        .getByRole("group")
        .filter({ has: page.getByRole("radio", { name: inPerson, exact: true }) });
      await expect(modes).toHaveCount(14);
      const mondayFirst = (new Date(`${day}T00:00Z`).getUTCDay() + 6) % 7;
      await modes
        .nth(mondayFirst * 2)
        .getByRole("radio", { name: inPerson, exact: true })
        .check();
      await modes
        .nth(mondayFirst * 2 + 1)
        .getByRole("radio", { name: t("proSlots", "mode.video"), exact: true })
        .check();
      await page.getByRole("button", { name: t("proSlots", "save"), exact: true }).click();
      await expect(page.getByText(t("proSlots", "saved")).first()).toBeVisible();

      // Le client voit le mode à côté de chaque heure, réserve le matin et lit « à l'adresse convenue ».
      const other = await openOtherPerson(browser, { baseURL, isMobile, locale });
      const client = other.page;
      const { slug, name: proName } = professional;
      await client.goto(`/${slug}?jour=${day}`);
      await expect(slotLink(client, slug, day, "09:00")).toContainText(
        t("booking", "chooseSlot.mode.inPerson"),
      );
      await expect(slotLink(client, slug, day, "14:00")).toContainText(t("booking", "chooseSlot.mode.video"));
      const phone = newClientPhone();
      const booking = { slug, name: "Salma Bennani", phone, locale, day };
      const inPersonId = await book(client, { ...booking, time: "09:00" });
      await expect(client.locator("main")).toContainText(
        t("booking", "done.modeInPerson", { name: proName }),
      );
      const videoId = await book(client, { ...booking, time: "14:00" });
      await expect(client.locator("main")).toContainText(t("booking", "done.modeVideo"));

      // Le professionnel lit les mêmes modes dans son agenda.
      await openAgendaDay(page, day);
      await expect(appointmentRow(page, inPersonId)).toHaveAccessibleName(new RegExp(inPerson, "i"));
      await expect(appointmentRow(page, videoId)).toHaveAccessibleName(
        new RegExp(t("proSlots", "mode.video"), "i"),
      );

      // Les rappels suivent : le sur place sans bouton de visio, la visio avec.
      letTimePass(inPersonId, { reminder: "DAY_BEFORE" });
      const inPersonReminder = await nextMessage(phone, 1);
      expect(inPersonReminder.templateName).toBe("rappel_sur_place");
      expect(inPersonReminder.urlButton).toBeUndefined();
      expectMessageMoment(inPersonReminder, inPersonId);
      // Une heure avant : la veille, l'heure serait la même que celle du premier rendez-vous déplacé.
      letTimePass(videoId, { reminder: "HOUR_BEFORE" });
      const videoReminder = await nextMessage(phone, 2);
      expect(videoReminder.templateName).toBe("rappel_visio");
      expect(videoReminder.urlButton?.value).toMatch(/^[\w-]{22}$/);
      expectMessageMoment(videoReminder, videoId);
      await other.context.close();
    },
  );
}
