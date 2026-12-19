import type { ProAccount } from "@rdv/db";

/**
 * Numéro de connexion du professionnel (ticket 040-c) : le numéro **prouvé** du compte (`ProAccount.provenPhoneE164`,
 * ticket 040-a), sinon le numéro seulement **déclaré** sur P2 (`Professional.declaredPhoneE164`), qui n'ouvre rien.
 * Lu par la ligne de P9, le sous-écran « Connexion par WhatsApp » et la carte « Pour vous connecter » de P11, à
 * partir du compte déjà lu par la garde (`requireReadyPro`) : aucune requête de plus.
 */
export interface ProLoginPhone {
  /** Numéro au format international (E.164), ou `null` s'il n'y en a aucun. */
  phoneE164: string | null;
  /** Vrai si ce numéro est prouvé par un code WhatsApp. */
  isProven: boolean;
}

export function proLoginPhoneOf(account: ProAccount): ProLoginPhone {
  if (account.provenPhoneE164) return { phoneE164: account.provenPhoneE164, isProven: true };
  return { phoneE164: account.professional?.declaredPhoneE164 ?? null, isProven: false };
}
