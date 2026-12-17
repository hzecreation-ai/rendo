import { describe, expect, it } from "vitest";
import { buildCancelledByProMessage } from "./whatsapp-messages";

// Ticket 018 : aperçu du message d'annulation montré sur P6, identique au modèle `annulation_par_le_professionnel`
// (`docs/design/maquettes/messages-whatsapp.md`, partie 3.3 ; textes fixés par le PO le 2026-12-16).
describe("message d'annulation par le professionnel", () => {
  it("français : trois lignes du modèle, heure du Maroc, pied", () => {
    const message = buildCancelledByProMessage("fr", {
      proName: "Nadia Tazi",
      date: "mardi 15 décembre",
      time: "18 h 00",
    });
    expect(message.body).toBe(
      "Bonjour,\n" +
        "Nadia Tazi a annulé votre rendez-vous du mardi 15 décembre à 18 h 00 (heure du Maroc, GMT).\n" +
        "Pour un autre rendez-vous, contactez directement votre professionnel.",
    );
    expect(message.footer).toBe("Ce numéro ne lit pas les messages.");
  });

  it("arabe : forme passive, nom du professionnel en fin de phrase", () => {
    const message = buildCancelledByProMessage("ar", {
      proName: "Nadia Tazi",
      date: "الثلاثاء 15 دجنبر",
      time: "18:00",
    });
    expect(message.body).toBe(
      "مرحبًا،\n" +
        "تم إلغاء موعدكم المقرر يوم الثلاثاء 15 دجنبر على الساعة 18:00 (بتوقيت المغرب، GMT) من طرف Nadia Tazi.\n" +
        "لموعد آخر، تواصلوا مباشرة مع من حجزتم عنده.",
    );
    expect(message.footer).toBe("هذا الرقم لا يقرأ الرسائل.");
  });

  it("un nom qui contient « $& » ou « {date} » est recopié tel quel", () => {
    const message = buildCancelledByProMessage("fr", {
      proName: "A $& {date}",
      date: "lundi 1 mars",
      time: "9 h 00",
    });
    expect(message.body).toContain("A $& {date} a annulé votre rendez-vous du lundi 1 mars");
  });
});
