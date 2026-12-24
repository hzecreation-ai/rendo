import { expect } from "@playwright/test";
import {
  allOn,
  appointmentRow,
  book,
  dayIn,
  expectMessageMoment,
  letTimePass,
  newClientPhone,
  nextMessage,
  openAgendaDay,
  openOtherPerson,
  receivedMessages,
  runScheduledPass,
  signInReadyProfessional,
  slotLink,
  tapReminderButton,
  test,
  textOf,
  useLocale,
} from "./helpers/all-on";
import { sendWhatsAppStatus } from "./helpers/client-login";
import { readAppointment, readJson } from "./helpers/database";
import { simulateMediaAnswer } from "./helpers/media";
import { useOwnClientIp } from "./helpers/pro-login";
import { addPushSubscription, fakeEndpoint, sentPushesTo, waitForPush } from "./helpers/push";
import { controlVideoSignal } from "./helpers/video-signal";

// Ticket 029-a : parcours complets du point 4 (deux rappels WhatsApp, « Je confirme » et « J'annule »), du point 5 (visio
// ouverte depuis le rappel, à deux) et de l'annulation par le professionnel. La vraie tâche planifiée envoie les
// messages (`runScheduledPass`) ; les liens et les boutons suivis sont ceux qu'elle a écrits dans ces messages.

test.describe.configure({ timeout: 180_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

const CLIENT = "Youssef El Idrissi";
const PROFESSIONAL = "Nadia Tazi";

/** Jour (Maroc = UTC) du début du rendez-vous, une fois le temps « passé ». */
function dayOf(appointmentId: string): string {
  return readJson<string>(`SELECT "startsAt" FROM "Appointment" WHERE "id" = '${appointmentId}'`).slice(
    0,
    10,
  );
}

for (const [locale, project] of [
  ["fr", "chromium-phone"],
  ["ar", "webkit-desktop"],
] as const) {
  test(
    `${locale} : point 4, rappel de la veille confirmé dans WhatsApp, rappel d'une heure avant, puis annulation`,
    allOn(project),
    async ({ page: client, context, browser, baseURL, isMobile }) => {
      const t = textOf(locale);
      const other = await openOtherPerson(browser, { baseURL, isMobile, locale });
      const pro = other.page;
      const { slug } = await signInReadyProfessional(pro, { baseURL, locale, name: PROFESSIONAL });
      const endpoint = fakeEndpoint();
      addPushSubscription(slug, endpoint);

      await useLocale(context, baseURL, locale);
      const phone = newClientPhone();
      const id = await book(client, { slug, day: dayIn(4), time: "10:00", name: CLIENT, phone, locale });
      await waitForPush(endpoint, 1);
      // Rien ne part tant que ce n'est pas l'heure.
      await runScheduledPass();
      expect(receivedMessages(phone)).toEqual([]);

      // La veille : le rappel, dans la langue du client ; il touche « Je confirme » dans WhatsApp.
      letTimePass(id, { reminder: "DAY_BEFORE" });
      const dayBefore = await nextMessage(phone, 1);
      expect(dayBefore).toMatchObject({ templateName: "rappel_visio", language: locale });
      expect(dayBefore.bodyVariables.pro_name).toBe(PROFESSIONAL);
      expectMessageMoment(dayBefore, id);
      await sendWhatsAppStatus(client.request, phone, "read");
      await tapReminderButton(client, { message: dayBefore, phone, button: "confirm" });

      // Le professionnel le voit : notification, agenda, fiche du rendez-vous.
      expect((await waitForPush(endpoint, 2)).message.title).toBe(t("push", "confirmed.title"));
      await openAgendaDay(pro, dayOf(id));
      await expect(appointmentRow(pro, id)).toContainText(t("proAgenda", "status.confirmed"));
      await appointmentRow(pro, id).click();
      await expect(pro).toHaveURL(new RegExp(`/pro/rendez-vous/${id}`));
      await expect(pro.locator('[data-message-kind="DAY_BEFORE"]')).toContainText(
        t("proAppointment", "messages.status.read"),
      );
      await expect(pro.locator('[data-message-kind="HOUR_BEFORE"]')).toContainText(
        t("proAppointment", "messages.status.planned"),
      );

      // Une heure avant : un second rappel, un seul même si la tâche repasse.
      letTimePass(id, { reminder: "HOUR_BEFORE" });
      const hourBefore = await nextMessage(phone, 2);
      expect(hourBefore.templateName).toBe("rappel_visio");
      expectMessageMoment(hourBefore, id);
      await runScheduledPass();
      expect(receivedMessages(phone)).toHaveLength(2);

      // Le lien du message ouvre son rendez-vous, déjà confirmé ; il l'annule finalement.
      await client.goto(`/rdv/${hourBefore.bodyVariables.manage_token}`);
      await expect(client.locator("[data-hydrated]").first()).toBeAttached();
      await expect(client.locator("main")).toContainText(t("clientAppointment", "status.confirmed"));
      await client.getByRole("link", { name: t("clientAppointment", "cancel"), exact: true }).click();
      await client
        .getByRole("button", { name: t("clientAppointment", "cancelConfirm.yes"), exact: true })
        .click();
      await expect(
        client.getByRole("status").filter({
          hasText: t("clientAppointment", "cancelled", { name: PROFESSIONAL }),
        }),
      ).toBeVisible();

      expect((await waitForPush(endpoint, 3)).message.title).toBe(t("push", "cancelled.title"));
      await openAgendaDay(pro, dayOf(id));
      await expect(appointmentRow(pro, id)).toContainText(t("proAgenda", "status.cancelledByClient"));
      await other.context.close();
    },
  );
}

for (const [locale, project] of [
  ["fr", "webkit-phone"],
  ["ar", "chromium-desktop"],
] as const) {
  test(
    `${locale} : point 4, « J'annule » dans WhatsApp : le professionnel le voit, plus aucun rappel`,
    allOn(project),
    async ({ page: client, context, browser, baseURL, isMobile }) => {
      const t = textOf(locale);
      const other = await openOtherPerson(browser, { baseURL, isMobile, locale });
      const { slug } = await signInReadyProfessional(other.page, { baseURL, locale, name: PROFESSIONAL });
      await useLocale(context, baseURL, locale);
      const phone = newClientPhone();
      const id = await book(client, { slug, day: dayIn(3), time: "11:00", name: CLIENT, phone, locale });
      letTimePass(id, { reminder: "DAY_BEFORE" });
      const reminder = await nextMessage(phone, 1);
      await tapReminderButton(client, { message: reminder, phone, button: "cancel" });

      await openAgendaDay(other.page, dayOf(id));
      await expect(appointmentRow(other.page, id)).toContainText(t("proAgenda", "status.cancelledByClient"));

      letTimePass(id, { reminder: "HOUR_BEFORE" });
      await runScheduledPass();
      expect(receivedMessages(phone)).toHaveLength(1);
      expect(readAppointment(id)).toMatchObject({ status: "CANCELLED", cancelledBy: "CLIENT" });
      await other.context.close();
    },
  );
}

for (const [locale, project] of [
  ["fr", "chromium-phone"],
  ["ar", "chromium-desktop"],
] as const) {
  test(
    `${locale} : point 5, la visio s'ouvre depuis le rappel ; à deux, malgré une coupure du réseau`,
    allOn(project),
    async ({ page: client, context, browser, baseURL, isMobile }) => {
      const t = textOf(locale);
      await simulateMediaAnswer(context, "granted");
      const other = await openOtherPerson(browser, { baseURL, isMobile, locale });
      await simulateMediaAnswer(other.context, "granted");
      const pro = other.page;
      const { slug } = await signInReadyProfessional(pro, { baseURL, locale, name: PROFESSIONAL });
      await useLocale(context, baseURL, locale);
      const phone = newClientPhone();
      const id = await book(client, { slug, day: dayIn(2), time: "09:00", name: CLIENT, phone, locale });

      letTimePass(id, { reminder: "HOUR_BEFORE" });
      const reminder = await nextMessage(phone, 1);
      expect(reminder.templateName).toBe("rappel_visio");
      letTimePass(id, { startsInMin: 5 });

      // Le client touche « Rejoindre la visio » dans le message : un geste, puis « Entrer ».
      const signal = await controlVideoSignal(client);
      await client.goto(`/visio/${reminder.urlButton!.value}`);
      const enter = client.getByRole("button", { name: t("video", "prejoin.enter"), exact: true });
      await expect(enter).toBeVisible();
      await enter.click();
      const clientControls = client.getByRole("group", { name: t("video", "room.controls") });
      await expect(clientControls).toBeVisible({ timeout: 20_000 });

      // Le professionnel entre depuis son agenda, puis la fiche du rendez-vous.
      await openAgendaDay(pro, dayOf(id));
      await expect(appointmentRow(pro, id).locator("[data-video-open]")).toBeVisible();
      await appointmentRow(pro, id).click();
      await pro.getByRole("link", { name: t("proAppointment", "joinVideo"), exact: true }).click();
      await pro.getByRole("button", { name: t("video", "prejoin.enter"), exact: true }).click();
      await expect(pro.getByRole("group", { name: t("video", "room.controls") })).toBeVisible({
        timeout: 20_000,
      });

      const proImage = client.getByLabel(t("video", "room.otherImage", { name: PROFESSIONAL }));
      const clientImage = pro.getByLabel(t("video", "room.otherImage", { name: CLIENT }));
      await expect(proImage).toBeVisible({ timeout: 20_000 });
      await expect(clientImage).toBeVisible({ timeout: 20_000 });

      // Coupure courte chez le client : l'écran le dit, puis la visio reprend d'elle-même.
      signal.cut();
      await expect(client.getByText(t("video", "network.reconnecting"))).toBeVisible({ timeout: 20_000 });
      signal.restore();
      await expect(client.getByText(t("video", "network.reconnecting"))).toHaveCount(0, { timeout: 30_000 });
      await expect(proImage).toBeVisible({ timeout: 20_000 });

      await clientControls.getByRole("button", { name: t("video", "room.hangUp"), exact: true }).click();
      await expect(client.getByRole("heading", { level: 1, name: t("video", "left.title") })).toBeVisible();
      await expect(pro.getByText(t("video", "room.otherLeft", { name: CLIENT }))).toBeVisible({
        timeout: 20_000,
      });
      await other.context.close();
    },
  );
}

for (const [locale, project] of [
  ["fr", "webkit-desktop"],
  ["ar", "chromium-phone"],
] as const) {
  test(
    `${locale} : le professionnel annule, le client reçoit le message WhatsApp et l'heure redevient libre`,
    allOn(project),
    async ({ page: pro, browser, baseURL, isMobile }) => {
      const t = textOf(locale);
      const { slug } = await signInReadyProfessional(pro, { baseURL, locale, name: PROFESSIONAL });
      const endpoint = fakeEndpoint();
      addPushSubscription(slug, endpoint);
      const other = await openOtherPerson(browser, { baseURL, isMobile, locale });
      const client = other.page;
      const phone = newClientPhone();
      const day = dayIn(3);
      const id = await book(client, { slug, day, time: "15:00", name: CLIENT, phone, locale });
      await waitForPush(endpoint, 1);
      await client.goto(`/${slug}?jour=${day}`);
      await expect(slotLink(client, slug, day, "14:00")).toBeVisible();
      await expect(slotLink(client, slug, day, "15:00")).toHaveCount(0);

      await openAgendaDay(pro, day);
      await appointmentRow(pro, id).click();
      const cancel = pro.getByRole("link", { name: t("proAppointment", "cancel"), exact: true });
      await expect(cancel).toHaveAttribute("data-hydrated", "");
      await cancel.click();
      await pro.getByRole("button", { name: t("proAppointment", "cancelConfirm.yes"), exact: true }).click();
      await expect(pro).toHaveURL(/\?issue=done$/);

      const message = await nextMessage(phone, 1);
      expect(message).toMatchObject({ templateName: "annulation_par_le_professionnel", language: locale });
      expect(message.bodyVariables.pro_name).toBe(PROFESSIONAL);
      expectMessageMoment(message, id);
      await pro.reload();
      await expect(pro.locator('[data-message-kind="CANCELLED_BY_PROFESSIONAL"]')).toContainText(
        t("proAppointment", "messages.status.sent"),
      );

      // L'heure est de nouveau proposée ; aucun rappel ne part plus, et le professionnel n'est pas notifié de son geste.
      await client.goto(`/${slug}?jour=${day}`);
      await expect(slotLink(client, slug, day, "15:00")).toBeVisible();
      letTimePass(id, { reminder: "HOUR_BEFORE" });
      await runScheduledPass();
      expect(receivedMessages(phone)).toHaveLength(1);
      expect(sentPushesTo(endpoint)).toHaveLength(1);
      await other.context.close();
    },
  );
}
