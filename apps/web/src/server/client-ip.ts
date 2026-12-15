/**
 * Adresse IP du navigateur, pour la limitation de débit (ticket 008, CA6).
 *
 * Derrière l'hébergeur, l'adresse vue par le serveur est celle de son relais : la vraie est dans l'en-tête
 * `X-Forwarded-For`. Un navigateur peut écrire lui-même des adresses dans cet en-tête ; le relais ajoute la
 * sienne À LA FIN. On garde donc la dernière, la seule que le navigateur ne peut pas choisir (un seul relais
 * devant le site, cas de Render [NON VÉRIFIÉ : à confirmer en recette, ticket 028]).
 */
export function clientIpFrom(headers: Pick<Headers, "get">): string {
  const forwardedFor = headers.get("x-forwarded-for");
  const lastForwarded = forwardedFor
    ?.split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .at(-1);
  return lastForwarded || headers.get("x-real-ip")?.trim() || "unknown";
}
