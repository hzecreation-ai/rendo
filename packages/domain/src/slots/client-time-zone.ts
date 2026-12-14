/** Longueur maximale d'un nom de fuseau IANA accepté (le plus long connu fait une trentaine de signes). */
const MAX_TIME_ZONE_LENGTH = 64;

/**
 * Rend le nom IANA reconnu d'un fuseau (ex. `europe/paris` → `Europe/Paris`), ou `null` s'il est inconnu.
 *
 * Les décalages fixes (`+01:00`), acceptés par certains moteurs, sont refusés : un fuseau se garde par son
 * nom pour suivre les changements d'heure (ADR 006).
 */
export function normalizeTimeZone(candidate: unknown): string | null {
  if (typeof candidate !== "string") {
    return null;
  }
  const trimmed = candidate.trim();
  if (trimmed === "" || trimmed.length > MAX_TIME_ZONE_LENGTH || /^[+\-−]/.test(trimmed)) {
    return null;
  }
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: trimmed }).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

/**
 * Fuseau du client à retenir : celui donné par son navigateur s'il est reconnu, sinon celui du
 * professionnel, sans erreur (ticket 003, CA4). La valeur reçue du navigateur n'est pas fiable : vide,
 * absente, inventée ou d'un autre type.
 */
export function resolveClientTimeZone(candidate: unknown, professionalTimeZone: string): string {
  return normalizeTimeZone(candidate) ?? professionalTimeZone;
}
