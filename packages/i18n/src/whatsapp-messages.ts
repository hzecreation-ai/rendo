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

/**
 * Message `annulation_par_le_professionnel` (ticket 018 : aperçu montré au professionnel sur P6 avant d'annuler ;
 * ticket 021-c : texte envoyé au faux WhatsApp), dans la langue du rendez-vous. Mêmes lignes que le modèle :
 * « Bonjour, », la phrase d'annulation, puis la phrase fixe ; l'heure avec `time.oneZone` (décision 26).
 */
export function buildCancelledByProMessage(
  locale: AppLocale,
  variables: CancelledByProVariables,
): WhatsAppMessageText {
  const { whatsapp, time } = MESSAGES[locale];
  const body = [
    whatsapp.greeting,
    fill(whatsapp.cancelledByPro.body, {
      proName: variables.proName,
      date: variables.date,
      time: fill(time.oneZone, { time: variables.time }),
    }),
    whatsapp.cancelledByPro.next,
  ].join("\n");
  return { body, footer: whatsapp.footer };
}
