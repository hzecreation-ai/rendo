/**
 * Où en est un professionnel (ADR 005, complément 2, point 7 ; ticket 009, CA6 et CA6 quater) : sur P2 tant qu'il
 * manque quelque chose, dans son espace ensuite. Appelée par la garde commune des pages `/pro/…` et par P1 après
 * la connexion. Reprise telle quelle par le ticket 040-a (interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE`).
 */
export interface ProOnboardingFacts {
  /** Le profil (`Professional`) existe : nom affiché enregistré, lien créé. */
  hasProfessional: boolean;
  /** Adresse e-mail prouvée (`User.emailVerified`, par code e-mail ou Google). */
  hasProvenEmail: boolean;
  /** Numéro prouvé par un code WhatsApp (`User.phoneNumber`, toujours vérifié). */
  hasProvenPhone: boolean;
  /** Numéro saisi sur P2 sans code (`Professional.declaredPhoneE164`). */
  hasDeclaredPhone: boolean;
  /**
   * Le numéro doit être prouvé par un code (à partir du ticket 040-a). Toujours faux au ticket 009 : un numéro
   * déclaré suffit alors.
   */
  isPhoneProofRequired: boolean;
  /**
   * Plafond général des codes WhatsApp atteint au moment de la requête (ticket 040-a, CA7 bis ; lu sans rien
   * consommer). Avec la preuve exigée, un numéro **déclaré** suffit alors pour entrer : il sera prouvé dès que le
   * plafond se libère. Sans effet quand la preuve n'est pas exigée.
   */
  isPhoneProofPaused: boolean;
}

/** Ce qui manque encore : le profil, le numéro, la preuve du numéro déclaré, l'adresse prouvée. */
export type ProOnboardingMissing = "PROFILE" | "PHONE" | "PHONE_PROOF" | "EMAIL";

export type ProOnboardingStep = { step: "READY" } | { step: "PROFILE"; missing: ProOnboardingMissing[] };

/**
 * - Sans preuve exigée (ticket 009) : prêt = profil + numéro prouvé **ou** déclaré.
 * - Preuve exigée (040-a) : prêt = profil + adresse prouvée + numéro prouvé ; un numéro seulement déclaré renvoie
 *   une fois sur P2 pour être prouvé (`PHONE_PROOF`), sauf pendant que les codes sont suspendus par le plafond
 *   général (`isPhoneProofPaused`, CA7 bis) : il suffit alors. L'adresse prouvée reste toujours exigée.
 */
export function getProOnboardingStep(facts: ProOnboardingFacts): ProOnboardingStep {
  const missing: ProOnboardingMissing[] = [];
  if (!facts.hasProfessional) missing.push("PROFILE");
  if (facts.isPhoneProofRequired) {
    if (!facts.hasProvenPhone) {
      if (!facts.hasDeclaredPhone) missing.push("PHONE");
      else if (!facts.isPhoneProofPaused) missing.push("PHONE_PROOF");
    }
    if (!facts.hasProvenEmail) missing.push("EMAIL");
  } else if (!facts.hasProvenPhone && !facts.hasDeclaredPhone) {
    missing.push("PHONE");
  }
  return missing.length === 0 ? { step: "READY" } : { step: "PROFILE", missing };
}
