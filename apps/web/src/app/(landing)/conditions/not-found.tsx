import { NotFoundContent } from "../../../components/not-found-view";

/**
 * Abonnement pas réglé (ticket 059-p, CA3) : la page « introuvable » du site, dans la langue de l'adresse. Titre de
 * l'onglet et `noindex` : `termsMetadata` (Next.js n'applique pas ceux d'un `not-found.tsx` placé ici).
 */
export default function NotFound() {
  return <NotFoundContent locales={["fr"]} />;
}
