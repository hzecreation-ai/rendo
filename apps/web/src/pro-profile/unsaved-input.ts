import type { ProAccount } from "@rdv/db";
import { normalizeProfileText, parseProMobile } from "@rdv/domain";
import type { ProfileFormState, ProfileFormValues } from "./profile-flow";

/**
 * Envoi de P2 depuis une page périmée (BUG-058) : le compte a changé depuis l'affichage, dans un autre onglet par
 * exemple. Ce que P2 ne peut plus enregistrer n'est jamais jeté en silence : l'action compare ce qui est envoyé à ce
 * qui est enregistré, et montre l'encadré d'échec si quelque chose serait perdu.
 *
 * `sent` ne contient que les champs présents dans l'envoi : le second temps (code) n'en renvoie qu'une partie.
 */
export type SentProfile = Partial<ProfileFormValues>;

/** Numéro ou adresse envoyés, différents de ceux du compte : seule une preuve pourrait les changer. */
export function hasUnsavedIdentifier(sent: SentProfile, account: ProAccount, accountEmail: string): boolean {
  if (sent.phone?.trim()) {
    const phone = parseProMobile(sent.phone);
    const known = account.provenPhoneE164 ?? account.professional?.declaredPhoneE164;
    if (!phone.ok || phone.e164 !== known) return true;
  }
  const email = sent.email?.trim().toLowerCase();
  return Boolean(email) && email !== accountEmail.toLowerCase();
}

/** Même question pour tout l'envoi : nom, métier, numéro, adresse. */
export function hasUnsavedInput(sent: SentProfile, account: ProAccount, accountEmail: string): boolean {
  const name = normalizeProfileText(sent.displayName ?? "");
  if (name !== "" && name !== account.professional?.displayName) return true;
  if (
    sent.profession !== undefined &&
    normalizeProfileText(sent.profession) !== (account.professional?.profession ?? "")
  ) {
    return true;
  }
  return hasUnsavedIdentifier(sent, account, accountEmail);
}

/** Envoi refusé : l'encadré d'échec existant, la saisie gardée (complétée par ce qui est enregistré). */
export function refusedProfileState(sent: SentProfile, account: ProAccount): ProfileFormState {
  return {
    values: {
      displayName: sent.displayName ?? account.professional?.displayName ?? "",
      profession: sent.profession ?? account.professional?.profession ?? "",
      phone: sent.phone ?? "",
      ...(sent.email === undefined ? {} : { email: sent.email }),
    },
    errors: {},
    isSaveFailed: true,
  };
}
