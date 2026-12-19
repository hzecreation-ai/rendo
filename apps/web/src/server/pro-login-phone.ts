import { forClientAccount, getDb } from "@rdv/db";

/**
 * Numéro de connexion du professionnel (ticket 040-c) : le numéro **prouvé** du compte (`User.phoneNumber`, toujours
 * vérifié), sinon le numéro seulement **déclaré** sur P2 (`Professional.declaredPhoneE164`), qui n'ouvre rien.
 * Lu par la ligne de P9, le sous-écran « Connexion par WhatsApp » et la carte « Pour vous connecter » de P11.
 *
 * Point de raccord avec 040-a : `ProAccount.provenPhoneE164` (ajouté par 040-a) donnera la même valeur sans requête
 * de plus ; on pourra lire ce champ à la fusion.
 */
export interface ProLoginPhone {
  /** Numéro au format international (E.164), ou `null` s'il n'y en a aucun. */
  phoneE164: string | null;
  /** Vrai si ce numéro est prouvé par un code WhatsApp. */
  isProven: boolean;
}

export async function readProLoginPhone(
  userId: string,
  declaredPhoneE164: string | null,
): Promise<ProLoginPhone> {
  const { provenPhoneE164 } = await forClientAccount(getDb(), userId).getAccountSummary();
  if (provenPhoneE164) return { phoneE164: provenPhoneE164, isProven: true };
  return { phoneE164: declaredPhoneE164, isProven: false };
}
