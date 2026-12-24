import type { SessionUser } from "../auth/server";

/** Ce que C3 dit du compte client (ticket 027-x, CA2 et CA6) ; `NONE` : rien. */
export type ClientAccountState = "OFFER" | "IN_ACCOUNT" | "OTHER_NUMBER" | "NONE";

/**
 * - Sans session : la proposition de compte.
 * - Connecté, même numéro prouvé que la réservation : le rendez-vous est dans son compte.
 * - Connecté, autre numéro prouvé : il n'y apparaîtra pas.
 * - Connecté **sans numéro prouvé** (entré par e-mail ou Google, ou professionnel qui essaie son lien) : rien ; ajouter
 *   ce numéro ferait apparaître le rendez-vous, et C7 le lui explique déjà (décision du PO du 2026-12-24).
 */
export function clientAccountStateOf(
  user: Pick<SessionUser, "provenPhoneE164"> | null,
  bookedPhoneE164: string,
): ClientAccountState {
  if (!user) return "OFFER";
  if (!user.provenPhoneE164) return "NONE";
  return user.provenPhoneE164 === bookedPhoneE164 ? "IN_ACCOUNT" : "OTHER_NUMBER";
}
