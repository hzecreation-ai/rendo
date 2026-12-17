import type { AppLocale } from "./locales";
import { MESSAGES } from "./messages";

/**
 * Texte d'un message WhatsApp tel que le client le lit : le corps (lignes séparées par un retour à la ligne) et le
 * pied (petit texte gris sous le message). Les modèles eux-mêmes vivent chez Meta ; ce texte est construit à partir
 * de leur copie dans les fichiers de traduction (clés `whatsapp.*`, `docs/design/maquettes/messages-whatsapp.md`,
 * partie 5), à tenir identique au modèle déposé.
 */
export interface WhatsAppMessageText {
  body: string;
  footer: string;
}

/** Variables du modèle `annulation_par_le_professionnel`, déjà écrites dans la langue du rendez-vous. */
export interface CancelledByProVariables {
  /** Nom affiché du professionnel. */
  proName: string;
  /** Jour et date au Maroc, en minuscules, sans année : « mercredi 16 décembre ». */
  date: string;
  /** Heure de début seule (« 16 h 00 » / « 16:00 ») ; la mention « heure du Maroc, GMT » est ajoutée ici. */
  time: string;
}

/** Remplace les `{nom}` d'un texte ; une valeur n'est jamais relue (aucun `$` ni `{` interprété dedans). */
function fill(template: string, values: Readonly<Record<string, string>>): string {
  return template.replace(/\{(\w+)\}/g, (match: string, name: string) => values[name] ?? match);
}

/** Variables des modèles `rappel_sur_place` et `rappel_visio`, déjà écrites dans la langue du rendez-vous. */
export interface ReminderVariables extends CancelledByProVariables {
  /** Adresse complète de l'écran C4 (`https://rendo.ma/rdv/{jeton}`), écrite en clair dans le message. */
  manageUrl: string;
}

/** Texte d'un rappel, avec les libellés de ses boutons dans l'ordre du modèle. */
export interface WhatsAppReminderText extends WhatsAppMessageText {
  buttons: string[];
}

/**
 * Heure écrite dans un message WhatsApp, avec la mention du fuseau (`time.oneZone`, décision 26) :
 * « 16 h 00 (heure du Maroc, GMT) » / « 16:00 (بتوقيت المغرب، GMT) ». C'est la variable `time` des modèles.
 */
export function formatMessageTime(locale: AppLocale, time: string): string {
  return fill(MESSAGES[locale].time.oneZone, { time });
}

/**
 * Message `rappel_sur_place` (ou `rappel_visio` si `isVideo`), tel que le client le lit (ticket 021-c), à partir
 * des clés `whatsapp.*` : « Bonjour, », le rappel, la phrase des boutons (et celle de la visio), le lien de C4
 * avant-dernier (Meta refuse un corps qui finit par une variable), puis la phrase fixe. Les étoiles du gras du
 * modèle déposé ne sont pas dans les clés.
 */
export function buildReminderMessage(
  locale: AppLocale,
  variables: ReminderVariables,
  options: { isVideo: boolean },
): WhatsAppReminderText {
  const { whatsapp } = MESSAGES[locale];
  const body = [
    whatsapp.greeting,
    fill(whatsapp.reminder.body, {
      proName: variables.proName,
      date: variables.date,
      time: formatMessageTime(locale, variables.time),
    }),
    "",
    whatsapp.reminder.actions,
    ...(options.isVideo ? [whatsapp.reminder.videoHint] : []),
    "",
    whatsapp.reminder.manageLink,
    variables.manageUrl,
    "",
    whatsapp.contactPro,
  ].join("\n");
  const buttons = [whatsapp.button.confirm, whatsapp.button.cancel];
  if (options.isVideo) buttons.push(whatsapp.button.joinVideo);
  return { body, footer: whatsapp.footer, buttons };
}

/**
 * Message `annulation_par_le_professionnel` (ticket 018 : aperçu montré au professionnel sur P6 avant d'annuler ;
 * ticket 021-c : texte envoyé au faux WhatsApp), dans la langue du rendez-vous. Mêmes lignes que le modèle :
 * « Bonjour, », la phrase d'annulation, puis la phrase fixe ; l'heure avec `time.oneZone` (décision 26).
 */
export function buildCancelledByProMessage(
  locale: AppLocale,
  variables: CancelledByProVariables,
): WhatsAppMessageText {
  const { whatsapp } = MESSAGES[locale];
  const body = [
    whatsapp.greeting,
    fill(whatsapp.cancelledByPro.body, {
      proName: variables.proName,
      date: variables.date,
      time: formatMessageTime(locale, variables.time),
    }),
    whatsapp.cancelledByPro.next,
  ].join("\n");
  return { body, footer: whatsapp.footer };
}
