import { isClientGoogleLoginVisible } from "../auth/google";
import { isClientAccountVisible, isProWhatsAppLoginVisible } from "../server/feature-flags";

type Environment = Readonly<Record<string, string | undefined>>;

/**
 * Clé de la ligne « Google » du tableau des destinataires (page Confidentialité, ticket 027-g, CA10) : « professionnel
 * ou client » seulement si le client peut vraiment continuer avec Google sur C6 (clés Google **et** compte client
 * ouvert, `isClientGoogleLoginVisible`) ; sinon le texte du ticket 037, qui ne parle que du professionnel.
 */
export function googleRecipientDataKey(env: Environment): "data" | "dataWithClientAccount" {
  return isClientGoogleLoginVisible(env) ? "dataWithClientAccount" : "data";
}

/**
 * Lignes et variantes de la page Confidentialité qui dépendent des interrupteurs (ticket 027-x, CA8, CA9 et CA12) :
 * - `hasClientAccount` : lignes du compte client, seulement avec `CLIENT_ACCOUNT_VISIBLE` ;
 * - codes de connexion par WhatsApp (ligne de Meta, durée des codes) : dès que le client **ou** le professionnel peut
 *   en recevoir (`CLIENT_ACCOUNT_VISIBLE` ou `PRO_WHATSAPP_LOGIN_VISIBLE`).
 */
export function privacyVariants(env: Environment) {
  const hasClientAccount = isClientAccountVisible(env);
  const hasWhatsAppCodes = hasClientAccount || isProWhatsAppLoginVisible(env);
  return {
    hasClientAccount,
    updatedOnKey: hasClientAccount ? "updatedOnWithClientAccount" : "updatedOn",
    metaDataKey: hasWhatsAppCodes ? "dataWithLoginCodes" : "data",
    resendDataKey: hasClientAccount ? "dataWithClientAccount" : "data",
    googleDataKey: googleRecipientDataKey(env),
    loginCodesRetentionKey: hasWhatsAppCodes ? "4WithLoginCodes" : "4",
  } as const;
}

export type PrivacyVariants = ReturnType<typeof privacyVariants>;
