import type { SecondFactorResult } from "./second-factor-flow";

/** État d'un formulaire de code de l'écran A1 (ticket 059-k). Jamais de clé ni de code de secours valable ici. */
export interface AdminCodeState {
  status:
    | "IDLE"
    | Extract<SecondFactorResult, "EMPTY" | "WRONG_CODE" | "TOO_MANY_ATTEMPTS" | "VERIFIED">
    /** Second facteur changé ou mise en place plus permise depuis l'affichage. */
    | "CHANGED"
    /** Panne, ou envoi qui n'aboutit pas. */
    | "FAILED";
  /** Code refusé, gardé dans le champ. */
  code: string;
}

export const INITIAL_CODE_STATE: AdminCodeState = { status: "IDLE", code: "" };

/** Envoi qui n'aboutit pas (coupure du réseau, BUG-011) : la saisie reste. */
export function toCodeSendFailed(_: AdminCodeState, formData: FormData): AdminCodeState {
  const code = formData.get("code");
  return { status: "FAILED", code: typeof code === "string" ? code : "" };
}

/** Écran montré à l'arrivée. */
export type VerificationMode = "CODE" | "SETUP" | "SETUP_NOT_ALLOWED";

export function verificationModeOf({
  isSecondFactorActive,
  isSetupAllowed,
}: {
  isSecondFactorActive: boolean;
  isSetupAllowed: boolean;
}): VerificationMode {
  if (isSecondFactorActive) return "CODE";
  return isSetupAllowed ? "SETUP" : "SETUP_NOT_ALLOWED";
}

/** Clé recopiée à la main : groupes de quatre caractères. */
export function groupSetupKey(key: string): string {
  return key.match(/.{1,4}/g)?.join(" ") ?? "";
}
