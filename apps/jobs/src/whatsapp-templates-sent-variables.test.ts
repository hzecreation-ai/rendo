import type { DueReminderForJob, ReminderSendTools } from "@rdv/db";
import type { AppointmentMode, ReminderKind } from "@rdv/domain";
import type { WhatsAppTemplate } from "@rdv/i18n";
import { FakeWhatsAppClient } from "@rdv/integrations";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sendDueReminders } from "./send-due-reminders";
import { getProductTemplates } from "./whatsapp-templates-command";

// Ticket 021-y, CA2 : le vrai envoi (`send-due-reminders.ts`) est lancé avec une fausse base, et ce qu'il envoie est
// comparé au modèle déposé. Si l'un change de nom de variable ou de position de bouton sans l'autre, ce test échoue.
const due = vi.hoisted(() => ({ reminder: undefined as unknown }));

vi.mock("@rdv/db", () => ({
  failInterruptedRemindersForJob: async () => 0,
  claimDueReminderForJob: async (_db: unknown, now: Date, handledIds: string[]) =>
    handledIds.length > 0 ? null : { reminderId: "r1", appointmentId: "a1", attempt: 1, dueAt: now },
  sendClaimedReminderForJob: async (
    _db: unknown,
    _claim: unknown,
    _now: Date,
    send: (reminder: DueReminderForJob, tools: ReminderSendTools) => unknown,
  ) =>
    send(due.reminder as DueReminderForJob, {
      createAccessLink: async (purpose) => `jeton-${purpose}`,
    }),
  releaseClaimedReminderForJob: async () => undefined,
}));

const NOW = new Date("2026-12-15T16:00:00Z");

async function send(kind: ReminderKind, mode: AppointmentMode, locale: "fr" | "ar") {
  due.reminder = {
    id: "r1",
    kind,
    locale,
    dueAt: NOW,
    attempt: 1,
    appointment: {
      id: "a1",
      status: kind === "CANCELLED_BY_PROFESSIONAL" ? "CANCELLED" : "BOOKED",
      startsAt: new Date("2026-12-16T16:00:00Z"),
      mode,
      professionalId: "p1",
      professionalName: "Nadia Tazi",
      isAccountDeletionRequested: false,
      clientPhoneE164: "+212612345678",
    },
  } satisfies DueReminderForJob;
  const whatsApp = new FakeWhatsAppClient({ log: () => undefined });
  await sendDueReminders({
    db: {} as never,
    whatsApp,
    clock: () => NOW,
    log: () => undefined,
    isVideoVisible: true,
  });
  expect(whatsApp.sentMessages).toHaveLength(1);
  return whatsApp.sentMessages[0]!;
}

/** Exemples du corps d'un modèle, par nom de variable. */
function bodyExamples(template: WhatsAppTemplate): Record<string, string> {
  return Object.fromEntries(
    template.components.flatMap((component) =>
      component.type === "BODY" && "example" in component
        ? component.example.body_text_named_params.map((param) => [param.param_name, param.example])
        : [],
    ),
  );
}

describe("CA2 : variables envoyées = variables des modèles déposés", () => {
  beforeEach(() => {
    due.reminder = undefined;
  });

  describe.each(["fr", "ar"] as const)("%s", (locale) => {
    it.each([
      ["rappel_sur_place", "DAY_BEFORE", "IN_PERSON"],
      ["rappel_visio", "HOUR_BEFORE", "VIDEO"],
      ["annulation_par_le_professionnel", "CANCELLED_BY_PROFESSIONAL", "IN_PERSON"],
    ] as const)("%s", async (name, kind, mode) => {
      const sent = await send(kind, mode, locale);
      expect(sent).toMatchObject({ templateName: name, language: locale });
      const template = getProductTemplates().find((item) => item.name === name && item.language === locale)!;
      const examples = bodyExamples(template);
      const variables = sent.bodyVariables as Record<string, string>;
      expect(Object.keys(variables).toSorted()).toEqual(Object.keys(examples).toSorted());
      // Le rendez-vous d'essai est celui des exemples : mêmes date et heure, au caractère près.
      expect(variables).toMatchObject({ date: examples.date, time: examples.time });

      const buttons = template.components.flatMap((component) =>
        component.type === "BUTTONS" ? component.buttons : [],
      );
      const urlButtonIndex = buttons.findIndex((button) => button.type === "URL");
      expect(sent.urlButton?.index ?? -1).toBe(urlButtonIndex);
    });
  });
});
