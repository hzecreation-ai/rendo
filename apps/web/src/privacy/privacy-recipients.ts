import { isClientGoogleLoginVisible } from "../auth/google";

type Environment = Readonly<Record<string, string | undefined>>;

/**
 * Clé de la ligne « Google » du tableau des destinataires (page Confidentialité, ticket 027-g, CA10) : « professionnel
 * ou client » seulement si le client peut vraiment continuer avec Google sur C6 (clés Google **et** compte client
 * ouvert, `isClientGoogleLoginVisible`) ; sinon le texte du ticket 037, qui ne parle que du professionnel.
 */
export function googleRecipientDataKey(env: Environment): "data" | "dataWithClientAccount" {
  return isClientGoogleLoginVisible(env) ? "dataWithClientAccount" : "data";
}
