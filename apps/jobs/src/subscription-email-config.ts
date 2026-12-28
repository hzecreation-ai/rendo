import { checkEmailAddress, normalizeEmailAddress } from "@rdv/domain";
import { type EmailSender, createEmailSender, readEmailMode } from "@rdv/integrations";

type Environment = Readonly<Record<string, string | undefined>>;

/** Réglage qui empêche d'envoyer les e-mails d'abonnement. Son message nomme le réglage, jamais sa valeur. */
export class SubscriptionEmailConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SubscriptionEmailConfigError";
  }
}

export interface SubscriptionEmailConfig {
  sender: EmailSender;
  /** Adresse de contact écrite dans les e-mails, la même que sur le site. */
  contact: string;
  /** Origine du site, sans barre finale : début du lien vers les conditions de l'abonnement (ticket 059-p). */
  siteOrigin: string;
}

/** Origine de `SITE_URL`, ou `null` si elle manque ou n'est pas une adresse web. */
function readSiteOrigin(value: string | undefined): string | null {
  const url = URL.parse(value?.trim() ?? "");
  return url && (url.protocol === "https:" || url.protocol === "http:") ? url.origin : null;
}

/**
 * Service d'e-mail, adresse de contact et adresse du site de la partie « e-mails d'abonnement » (tickets 059-h et
 * 059-p). Lus seulement quand cette partie tourne : un mauvais réglage la fait échouer sans toucher aux rappels, d'où l'absence de contrôle au
 * démarrage de la tâche (`job-environment.ts`).
 *
 * En production (`SEARCH_INDEXING=1`), le faux service est refusé : il noterait « envoyé » sans que rien ne parte.
 */
export function createSubscriptionEmailConfig(
  environment: Environment,
  log: (line: string) => void,
): SubscriptionEmailConfig {
  let sender: EmailSender;
  try {
    if (environment.SEARCH_INDEXING === "1" && readEmailMode(environment.EMAIL_MODE) !== "real") {
      throw new Error("EMAIL_MODE doit valoir « real » en production.");
    }
    sender = createEmailSender({
      mode: environment.EMAIL_MODE,
      apiKey: environment.RESEND_API_KEY,
      from: environment.EMAIL_FROM,
      fake: { log },
    });
  } catch (error) {
    // Messages écrits par nous (`createEmailSender` compris) : des noms de réglages, aucune valeur.
    throw new SubscriptionEmailConfigError(
      error instanceof Error ? error.message : "Service d'e-mail illisible.",
    );
  }
  const contact = environment.CONTACT_EMAIL?.trim() ?? "";
  if (checkEmailAddress(contact) !== "VALID") {
    throw new SubscriptionEmailConfigError("CONTACT_EMAIL manque ou n'est pas une adresse.");
  }
  // Sans elle, l'e-mail qui demande de payer partirait sans les conditions, ou avec un lien faux.
  const siteOrigin = readSiteOrigin(environment.SITE_URL);
  if (siteOrigin === null)
    throw new SubscriptionEmailConfigError("SITE_URL manque ou n'est pas une adresse.");
  return { sender, contact: normalizeEmailAddress(contact), siteOrigin };
}
