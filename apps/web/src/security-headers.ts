/**
 * En-têtes de sécurité posés sur toutes les réponses du site (architecture, partie 9.3).
 *
 * Politique de contenu (CSP) : tout vient de notre propre site. Next.js insère de petits scripts
 * en ligne pour démarrer la page ; sans « nonce » (qui obligerait à rendre chaque page à la demande,
 * contraire aux pages statiques de l'ADR 007), il faut autoriser `'unsafe-inline'` pour les scripts.
 * Le mode développement de React a en plus besoin de `'unsafe-eval'`.
 * Le ticket notifications (024) élargira `connect-src` au besoin.
 */

/** Réglages de la CSP qui dépendent de l'environnement du build. */
export type SecurityHeadersOptions = {
  /** Mode développement (`next dev`). */
  isDev: boolean;
  /** Adresse du serveur LiveKit (`LIVEKIT_URL`), lue au build ; absente ou illisible : LiveKit Cloud. */
  videoServerUrl?: string;
  /**
   * Build des tests de bout en bout (`build:e2e`) : le site, construit comme en production, joint le serveur
   * LiveKit local. Jamais posé pour la recette ni la production.
   */
  allowsLocalVideoServer?: boolean;
};

/**
 * Repli quand `LIVEKIT_URL` n'est pas connue au build : tout projet LiveKit Cloud (connexion WebSocket chiffrée et
 * réglages de région en HTTPS). À resserrer au ticket 022-z, quand l'adresse du projet sera posée sur Render au
 * moment du build (elle donne alors le seul hôte autorisé).
 */
export const LIVEKIT_CLOUD_CONNECT_SOURCES = ["wss://*.livekit.cloud", "https://*.livekit.cloud"];

/**
 * Serveur LiveKit **local** (`docker-compose.yml`, profil `livekit`, port 7880 ; un autre port possible pour les
 * tests, `E2E_LIVEKIT_URL`) : seulement en développement et dans le build des tests. Ces adresses ne joignent que
 * l'ordinateur du visiteur lui-même ; en production, un script injecté pourrait s'en servir : elles n'y sont jamais.
 */
export const LOCAL_VIDEO_CONNECT_SOURCES = [
  "ws://localhost:*",
  "ws://127.0.0.1:*",
  "http://localhost:*",
  "http://127.0.0.1:*",
];

/**
 * Serveurs de visio que la page peut joindre (`connect-src`, ticket 022-c ; ADR 003). Avec `LIVEKIT_URL` en
 * `wss://` (ou `ws://` en local) : ce seul hôte, en WebSocket et en HTTP(S) (réglages de région). Le son et l'image
 * passent par WebRTC, que la CSP ne règle pas.
 */
export function videoConnectSources({
  isDev,
  videoServerUrl,
  allowsLocalVideoServer = false,
}: SecurityHeadersOptions): string[] {
  const local = isDev || allowsLocalVideoServer ? LOCAL_VIDEO_CONNECT_SOURCES : [];
  const configured = configuredVideoSources(videoServerUrl);
  const isLocalHost =
    configured !== null && /^(ws|http):\/\/(localhost|127\.0\.0\.1)(:|$)/.test(configured[0]!);
  // Un serveur local en clair n'est accepté qu'avec les adresses locales (développement, tests) ; sinon, repli.
  const remote =
    configured === null || (isLocalHost && local.length === 0) ? LIVEKIT_CLOUD_CONNECT_SOURCES : configured;
  return [...new Set([...remote, ...local])];
}

/** Hôte de `LIVEKIT_URL` en WebSocket et en HTTP(S), ou `null` si l'adresse est absente ou illisible. */
function configuredVideoSources(videoServerUrl: string | undefined): string[] | null {
  if (!videoServerUrl) return null;
  let url: URL;
  try {
    url = new URL(videoServerUrl);
  } catch {
    return null;
  }
  if (url.protocol === "wss:") return [`wss://${url.host}`, `https://${url.host}`];
  if (url.protocol === "ws:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1")) {
    return [`ws://${url.host}`, `http://${url.host}`];
  }
  return null;
}

/** Page de connexion de Google (ticket 013), seule destination de formulaire hors de notre site. */
export const GOOGLE_SIGN_IN_ORIGIN = "https://accounts.google.com";

export function buildContentSecurityPolicy(options: SecurityHeadersOptions): string {
  const { isDev } = options;
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:"],
    "font-src": ["'self'"],
    "connect-src": ["'self'", ...videoConnectSources(options)],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    // Ticket 013 : « Continuer avec Google » envoie un formulaire à notre site, qui répond par une redirection vers la
    // page de Google ; sans JavaScript, le navigateur applique `form-action` à cette redirection.
    "form-action": ["'self'", GOOGLE_SIGN_IN_ORIGIN],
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

export function buildSecurityHeaders(options: SecurityHeadersOptions): { key: string; value: string }[] {
  const { isDev } = options;
  return [
    { key: "Content-Security-Policy", value: buildContentSecurityPolicy(options) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: STRICT_TRANSPORT_SECURITY }]),
  ];
}
