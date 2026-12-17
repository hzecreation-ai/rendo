import { describe, expect, it } from "vitest";
import { buildCancelledByProMessage, buildReminderMessage, formatMessageTime } from "./whatsapp-messages";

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

// Ticket 021-c : texte des rappels tel que le client le lit, identique aux modèles déposés chez Meta (« Textes
// exacts » de la fiche 021-c, fixés par le PO le 2026-12-16), sans les étoiles du gras.
describe("rappel (rappel_sur_place et rappel_visio)", () => {
  const NBSP = " ";
  const frVariables = {
    proName: "Nadia Tazi",
    date: "mercredi 16 décembre",
    time: `16${NBSP}h${NBSP}00`,
    manageUrl: "https://rendo.ma/rdv/Zr4abcdefghijklmnopqr",
  };

  it("français, sur place : lignes du modèle, lien de C4 avant-dernier, deux boutons", () => {
    const message = buildReminderMessage("fr", frVariables, { isVideo: false });
    expect(message.body).toBe(
      "Bonjour,\n" +
        `Rappel de votre rendez-vous avec Nadia Tazi le mercredi 16 décembre à 16${NBSP}h${NBSP}00 (heure du Maroc, GMT).\n` +
        "\n" +
        "Vous pouvez le confirmer ou l'annuler avec les boutons ci-dessous.\n" +
        "\n" +
        `Voir votre rendez-vous${NBSP}:\n` +
        "https://rendo.ma/rdv/Zr4abcdefghijklmnopqr\n" +
        "\n" +
        "Pour toute question, contactez directement votre professionnel.",
    );
    expect(message.footer).toBe("Ce numéro ne lit pas les messages.");
    expect(message.buttons).toEqual(["Je confirme", "J'annule"]);
  });

  it("français, visio : la phrase de la visio suit celle des boutons, troisième bouton", () => {
    const message = buildReminderMessage("fr", frVariables, { isVideo: true });
    expect(message.body).toContain(
      "Vous pouvez le confirmer ou l'annuler avec les boutons ci-dessous.\n" +
        `Au moment du rendez-vous, appuyez sur «${NBSP}Rejoindre la visio${NBSP}»${NBSP}: rien à installer.\n\n`,
    );
    expect(message.buttons).toEqual(["Je confirme", "J'annule", "Rejoindre la visio"]);
  });

  it("arabe : textes du PO, heure du Maroc, boutons", () => {
    const message = buildReminderMessage(
      "ar",
      {
        proName: "نادية التازي",
        date: "الأربعاء 16 دجنبر",
        time: "16:00",
        manageUrl: "https://rendo.ma/rdv/Zr4abcdefghijklmnopqr",
      },
      { isVideo: true },
    );
    expect(message.body).toBe(
      "مرحبًا،\n" +
        "تذكير بموعدكم مع نادية التازي يوم الأربعاء 16 دجنبر على الساعة 16:00 (بتوقيت المغرب، GMT).\n" +
        "\n" +
        "يمكنكم تأكيده أو إلغاؤه بالزرين أسفله.\n" +
        "عند حلول الموعد، اضغطوا على «الانضمام إلى الفيديو» دون تثبيت أي شيء.\n" +
        "\n" +
        "لرؤية موعدكم:\n" +
        "https://rendo.ma/rdv/Zr4abcdefghijklmnopqr\n" +
        "\n" +
        "للاستفسار، تواصلوا مباشرة مع من حجزتم عنده.",
    );
    expect(message.footer).toBe("هذا الرقم لا يقرأ الرسائل.");
    expect(message.buttons).toEqual(["أؤكد الموعد", "أُلغي الموعد", "الانضمام إلى الفيديو"]);
  });

  it("un nom qui contient « $& » ou « {time} » est recopié tel quel", () => {
    const message = buildReminderMessage(
      "fr",
      { ...frVariables, proName: "A $& {time}" },
      { isVideo: false },
    );
    expect(message.body).toContain("avec A $& {time} le mercredi 16 décembre");
  });

  it("heure des messages : time.oneZone dans les deux langues", () => {
    expect(formatMessageTime("fr", `9${NBSP}h${NBSP}30`)).toBe(`9${NBSP}h${NBSP}30 (heure du Maroc, GMT)`);
    expect(formatMessageTime("ar", "09:30")).toBe("09:30 (بتوقيت المغرب، GMT)");
  });
});
