import { checkEmailAddress, normalizeEmailAddress } from "@rdv/domain";

type Environment = Readonly<Record<string, string | undefined>>;

/** Réglages de l'administration (ticket 059-c ; ADR 010, partie 4), saisis par le porteur chez l'hébergeur. */
export interface AdminSettings {
  /**
   * `ADMIN_EMAIL`, sans espaces autour et en minuscules : adresse du seul compte administrateur. `null` si elle est
   * absente ou mal écrite : l'administration n'existe pas.
   */
  adminEmail: string | null;
  /** `ADMIN_SETUP_ALLOWED` vaut exactement `true` : mise en place du second facteur permise, le temps de l'opération. */
  isSetupAllowed: boolean;
}

/** Avertissements déjà écrits : une seule fois chacun par processus, donc de nouveau à chaque redémarrage. */
const writtenWarnings = new Set<string>();

/**
 * Lit les réglages de l'administration, à chaque requête. L'adresse n'apparaît jamais dans le journal : seuls les
 * noms des réglages y sont écrits.
 */
export function readAdminSettings(
  environment: Environment = process.env,
  warn: (message: string) => void = console.warn,
): AdminSettings {
  const warnOnce = (message: string) => {
    if (writtenWarnings.has(message)) return;
    writtenWarnings.add(message);
    warn(message);
  };

  const emailCheck = checkEmailAddress(environment.ADMIN_EMAIL ?? "");
  if (emailCheck === "INVALID") warnOnce("Réglage ADMIN_EMAIL illisible : l'administration reste fermée.");
  const isSetupAllowed = environment.ADMIN_SETUP_ALLOWED === "true";
  if (isSetupAllowed) {
    warnOnce(
      "Réglage ADMIN_SETUP_ALLOWED posé : la mise en place du second facteur est permise. À retirer après usage.",
    );
  }
  return {
    adminEmail: emailCheck === "VALID" ? normalizeEmailAddress(environment.ADMIN_EMAIL ?? "") : null,
    isSetupAllowed,
  };
}

/**
 * L'adresse est-elle celle de l'administrateur ? Majuscules et espaces autour ignorés ; toujours faux sans
 * `ADMIN_EMAIL`. Ne dit pas si l'adresse est prouvée : c'est à l'appelant de le vérifier (ticket 059-g).
 */
export function isAdminEmail({ adminEmail }: AdminSettings, email: string): boolean {
  return adminEmail !== null && normalizeEmailAddress(email) === adminEmail;
}
