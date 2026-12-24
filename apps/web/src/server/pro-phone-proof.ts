import { type DbClient, type ProAccount } from "@rdv/db";
import { WA_AUTH_DAILY_CAP_SUBJECT, readWaAuthDailyCap, waAuthDailyCapRule } from "@rdv/domain";
import { type PhoneProofSettings, NO_PHONE_PROOF } from "../auth/paths";
import { isProWhatsAppLoginVisible } from "./feature-flags";
import { rateLimitHashKey, readRateLimitCount } from "./rate-limit";

type Environment = Readonly<Record<string, string | undefined>>;

/**
 * Plafond général des codes WhatsApp atteint (ticket 040-a, CA7 bis) : le compteur commun de 027-a est **lu**, rien
 * n'est consommé. Même règle que l'envoi : la demande refusée est celle qui dépasse le plafond, donc le plafond est
 * atteint dès que le total de la fenêtre l'égale.
 */
export async function isWaAuthDailyCapReached(
  db: DbClient,
  environment: Environment = process.env,
  now: Date = new Date(),
): Promise<boolean> {
  const cap = readWaAuthDailyCap(environment.WA_AUTH_DAILY_CAP);
  const count = await readRateLimitCount(
    db,
    rateLimitHashKey(environment),
    waAuthDailyCapRule(cap),
    WA_AUTH_DAILY_CAP_SUBJECT,
    now,
  );
  return count >= cap;
}

/**
 * Règles du numéro pour la mise en route de ce compte (ticket 040-a, CA1 et CA7 bis) : preuve exigée si
 * l'interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` est allumé ; le plafond général n'est lu que s'il peut changer quelque
 * chose (preuve exigée, numéro seulement déclaré), pour ne pas ajouter une requête à chaque page.
 */
export async function readPhoneProofSettings(
  db: DbClient,
  account: ProAccount | null,
  environment: Environment = process.env,
  now: Date = new Date(),
): Promise<PhoneProofSettings> {
  if (!isProWhatsAppLoginVisible(environment)) return NO_PHONE_PROOF;
  const hasOnlyDeclaredPhone =
    account !== null && !account.hasProvenPhone && account.professional?.declaredPhoneE164 != null;
  return {
    isPhoneProofRequired: true,
    isPhoneProofPaused: hasOnlyDeclaredPhone ? await isWaAuthDailyCapReached(db, environment, now) : false,
  };
}
