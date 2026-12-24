import { expect } from "@playwright/test";
import {
  allOn,
  appointmentRow,
  book,
  dayIn,
  letTimePass,
  newClientPhone,
  nextMessage,
  openAgendaDay,
  openOtherPerson,
  receivedMessages,
  runScheduledPass,
  signInReadyProfessional,
  slotLink,
  test,
  textOf,
} from "./helpers/all-on";
import { readJson } from "./helpers/database";
import { LOGIN_PATH, readLoginCode, requestCode, useOwnClientIp } from "./helpers/pro-login";

// Ticket 029-a, CA4 : corriger et supprimer, de bout en bout, avec la vraie tâche planifiée (rappels et effacement).
// Le compte client supprimé est dans `parcours-historique-et-compte.spec.ts`.

test.describe.configure({ timeout: 180_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

for (const [locale, project] of [
  ["fr", "webkit-desktop"],
  ["ar", "chromium-phone"],
] as const) {
  test(
    `${locale} : nom corrigé entre les deux rappels : l'ancien dans le premier, le nouveau dans le suivant`,
    allOn(project),
    async ({ page: pro, browser, baseURL, isMobile }) => {
      const t = textOf(locale);
      const { slug } = await signInReadyProfessional(pro, { baseURL, locale, name: "Nadia Tazzi" });
      const other = await openOtherPerson(browser, { baseURL, isMobile, locale });
      const client = other.page;
      const phone = newClientPhone();
      const id = await book(client, {
        slug,
        day: dayIn(3),
        time: "14:00",
        name: "Youssef El Idrissi",
        phone,
        locale,
      });
      letTimePass(id, { reminder: "DAY_BEFORE" });
      expect((await nextMessage(phone, 1)).bodyVariables.pro_name).toBe("Nadia Tazzi");

      await pro.goto("/pro/reglages/compte");
      await pro.waitForLoadState("networkidle");
      await pro.getByLabel(t("proProfile", "nameLabel"), { exact: true }).fill("Nadia Tazi");
      await pro.getByRole("button", { name: t("proAccount", "save"), exact: true }).click();
      await expect(pro.locator("main [role=status]")).toHaveText(t("proAccount", "saved"));

      letTimePass(id, { reminder: "HOUR_BEFORE" });
      const reminder = await nextMessage(phone, 2);
      expect(reminder.bodyVariables.pro_name).toBe("Nadia Tazi");
      // Le lien du professionnel n'a pas changé, et sa page porte le nouveau nom.
      await client.goto(`/${slug}`);
      await expect(client.locator("header")).toContainText("Nadia Tazi");
      await client.goto(`/rdv/${reminder.bodyVariables.manage_token}`);
      await expect(client).toHaveTitle(t("clientAppointment", "pageTitle", { name: "Nadia Tazi" }));
      await other.context.close();
    },
  );
}

for (const [locale, project] of [
  ["fr", "chromium-desktop"],
  ["ar", "webkit-phone"],
] as const) {
  test(
    `${locale} : client supprimé par le professionnel : créneau libre, lien du rappel mort, plus aucun message`,
    allOn(project),
    async ({ page: pro, browser, baseURL, isMobile }) => {
      const t = textOf(locale);
      const { slug } = await signInReadyProfessional(pro, { baseURL, locale, name: "Nadia Tazi" });
      const other = await openOtherPerson(browser, { baseURL, isMobile, locale });
      const client = other.page;
      const phone = newClientPhone();
      const booking = { slug, name: "Salma Bennani", phone, locale };
      const day = dayIn(4);
      const reminded = await book(client, { ...booking, day: dayIn(2), time: "10:00" });
      await book(client, { ...booking, day, time: "15:00" });
      letTimePass(reminded, { reminder: "DAY_BEFORE" });
      const reminder = await nextMessage(phone, 1);
      await client.goto(`/${slug}?jour=${day}`);
      await expect(slotLink(client, slug, day, "15:00")).toHaveCount(0);

      await pro.goto("/pro/clients");
      await pro.locator("#p7-list [data-list-row]").click();
      const trigger = pro.getByRole("link", { name: t("proClient", "delete.action"), exact: true });
      await expect(trigger).toHaveAttribute("data-hydrated", "");
      await trigger.click();
      await pro.getByRole("button", { name: t("proClient", "deleteConfirm.yes"), exact: true }).click();
      await expect(pro).toHaveURL(/\/pro\/clients$/);
      await expect(pro.locator("main")).toContainText(t("proClient", "deleted", { client: "Salma Bennani" }));

      await client.goto(`/${slug}?jour=${day}`);
      await expect(slotLink(client, slug, day, "15:00")).toBeVisible();
      await client.goto(`/rdv/${reminder.bodyVariables.manage_token}`);
      await expect(client.getByRole("heading", { level: 1 })).toHaveText(
        t("clientAppointment", "linkExpired.title"),
      );
      await runScheduledPass();
      expect(receivedMessages(phone)).toHaveLength(1);
      // Plus rien de ce client en base, numéro compris.
      expect(readJson<number>(`SELECT count(*)::int FROM "Client" WHERE "phoneE164" = '${phone}'`)).toBe(0);
      await other.context.close();
    },
  );
}

for (const [locale, project] of [
  ["fr", "webkit-phone"],
  ["ar", "chromium-desktop"],
] as const) {
  test(
    `${locale} : compte de professionnel supprimé : client prévenu, tout effacé par la tâche, adresse réutilisable`,
    allOn(project),
    async ({ page: pro, browser, baseURL, isMobile }) => {
      const t = textOf(locale);
      const { slug, email } = await signInReadyProfessional(pro, { baseURL, locale, name: "Nadia Tazi" });
      const other = await openOtherPerson(browser, { baseURL, isMobile, locale });
      const client = other.page;
      const phone = newClientPhone();
      const day = dayIn(3);
      const id = await book(client, { slug, day, time: "09:00", name: "Salma Bennani", phone, locale });
      await openAgendaDay(pro, day);
      await expect(appointmentRow(pro, id)).toBeVisible();

      await pro.goto("/pro/reglages/compte");
      const zone = pro.locator("[data-delete-account]");
      await expect(zone.locator("[data-delete-trigger][data-hydrated]")).toBeVisible();
      await zone.getByRole("link", { name: t("proAccount", "delete.action"), exact: true }).click();
      const confirm = pro.locator("[data-delete-confirm]");
      await expect(confirm).toContainText(t("proAccount", "deleteConfirm.message"));
      // Date et heure lues avant l'effacement, pour vérifier le message ensuite.
      const startsAt = `${day}T09:00`;
      await confirm.getByRole("button", { name: t("proAccount", "deleteConfirm.yes"), exact: true }).click();
      await expect(pro).toHaveURL(/\/pro\/compte-supprime\?messages=1$/);

      // La tâche envoie le message d'annulation, puis efface tout.
      const message = await nextMessage(phone, 1);
      expect(message).toMatchObject({ templateName: "annulation_par_le_professionnel", language: locale });
      expect(message.bodyVariables.date).toContain(String(Number(startsAt.slice(8, 10))));
      expect(message.bodyVariables.pro_name).toBe("Nadia Tazi");
      expect(
        readJson<Record<string, number>>(
          `SELECT json_build_object('users', (SELECT count(*) FROM "User" WHERE "email" = '${email}'), ` +
            `'professionals', (SELECT count(*) FROM "Professional" WHERE "slug" = '${slug}'), ` +
            `'clients', (SELECT count(*) FROM "Client" WHERE "phoneE164" = '${phone}'), ` +
            `'appointments', (SELECT count(*) FROM "Appointment" WHERE "id" = '${id}'))`,
        ),
      ).toEqual({ users: 0, professionals: 0, clients: 0, appointments: 0 });
      expect((await client.goto(`/${slug}`))?.status()).toBe(404);

      // La même adresse ouvre un compte neuf, sans rien de l'ancien.
      const previousCode = await readLoginCode(email);
      await pro.goto(LOGIN_PATH);
      await requestCode(pro, email, t("authCode", "sendEmail"));
      await pro.getByLabel(t("authCode", "label")).fill(await readLoginCode(email, previousCode));
      await pro.getByRole("button", { name: t("authCode", "submit"), exact: true }).click();
      await expect(pro).toHaveURL(/\/pro\/profil$/);
      await expect(pro.getByLabel(t("proProfile", "nameLabel"), { exact: true })).toHaveValue("");
      await other.context.close();
    },
  );
}
