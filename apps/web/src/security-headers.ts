/**
 * En-têtes de sécurité posés sur toutes les réponses du site (architecture, partie 9.3).
 *
 * Politique de contenu (CSP) : tout vient de notre propre site. Next.js insère de petits scripts
 * en ligne pour démarrer la page ; sans « nonce » (qui obligerait à rendre chaque page à la demande,
 * contraire aux pages statiques de l'ADR 007), il faut autoriser `'unsafe-inline'` pour les scripts.
 * Le mode développement de React a en plus besoin de `'unsafe-eval'`.
 * Les tickets visio (022) et notifications (024) élargiront `connect-src` et `media-src` au besoin.
 */
export function buildContentSecurityPolicy({ isDev }: { isDev: boolean }): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:"],
    "font-src": ["'self'"],
    "connect-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    // Le site ne peut pas être affiché dans un cadre d'un autre site (protection contre le « clickjacking »).
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}

/**
 * HTTPS obligatoire (HSTS) : une fois le site ouvert en HTTPS, le navigateur refuse pendant deux ans de le
 * rouvrir en HTTP simple. L'hébergeur (Render) fournit déjà le HTTPS et redirige le HTTP. Les navigateurs
 * ignorent cet en-tête sur une adresse en HTTP (poste local, tests) ; jamais envoyé en développement.
 * Sans `includeSubDomains` ni `preload` : à décider avec le nom de domaine (ticket 028).
 */
export const STRICT_TRANSPORT_SECURITY = "max-age=63072000";

export function buildSecurityHeaders({ isDev }: { isDev: boolean }): { key: string; value: string }[] {
  return [
    { key: "Content-Security-Policy", value: buildContentSecurityPolicy({ isDev }) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: STRICT_TRANSPORT_SECURITY }]),
  ];
}
