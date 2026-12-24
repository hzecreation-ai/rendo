import { networkInterfaces } from "node:os";

// Réseau fermé (BUG-045) : aucun test ne peut joindre un vrai service (Google, Meta…), même par une demande qui échappe
// à `page.route` (sous WebKit, une redirection parfois). Tout ce qui ne va pas à cette machine passe par un mandataire
// qui n'existe pas : la demande échoue aussitôt. Les adresses de la machine sont permises : site, base, LiveKit.
export const CLOSED_PROXY = "http://127.0.0.1:9";
export const OWN_ADDRESSES = [
  "localhost",
  "127.0.0.1",
  ...Object.values(networkInterfaces())
    .flatMap((addresses) => addresses ?? [])
    .filter(({ family, internal }) => family === "IPv4" && !internal)
    .map(({ address }) => address),
].join(",");
/** Même règle pour les appels faits par le site et par la tâche planifiée (Node.js 24 lit ces réglages pour `fetch`). */
export const closedNetworkEnvironment = {
  NODE_USE_ENV_PROXY: "1",
  HTTP_PROXY: CLOSED_PROXY,
  HTTPS_PROXY: CLOSED_PROXY,
  NO_PROXY: OWN_ADDRESSES,
};
