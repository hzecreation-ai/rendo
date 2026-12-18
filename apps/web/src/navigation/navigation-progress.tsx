"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { useIsHydrated } from "../components/browser-state";
import { navigationProgress, navigationTargetOf, pageKeyOf } from "./navigation-progress-store";

/** Écran visé par ce clic sur un lien, ou `null` (voir `navigationTargetOf`). */
function targetOfClick(event: MouseEvent): string | null {
  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(anchor instanceof HTMLAnchorElement)) return null;
  return navigationTargetOf(
    {
      href: anchor.href,
      target: anchor.target,
      hasDownload: anchor.hasAttribute("download"),
      button: event.button,
      hasModifier: event.metaKey || event.ctrlKey || event.shiftKey || event.altKey,
      isDefaultPrevented: event.defaultPrevented,
    },
    window.location.href,
  );
}

/**
 * Indicateur de chargement commun de l'espace du professionnel (ticket 046 ; maquette
 * `indicateur-de-chargement.md`, direction A validée par le porteur le 2026-12-18) : une fine barre de 4 px tout en
 * haut de la fenêtre, à la couleur du thème, qui court dans le sens de la lecture tant que l'écran suivant n'est pas
 * affiché. L'écran d'avant reste affiché et utilisable (pas de squelette) ; la barre est posée par-dessus, elle ne
 * pousse rien.
 *
 * - Ce qui la lance : un lien de Next.js de l'espace (`ProgressLink` : menu, lignes de P7 et P8, « Retour »,
 *   « Voir plus »), un lien `<a>` ordinaire que rien n'arrête (rechargement complet : lignes de P5, « Retour » de
 *   P8 sur ordinateur), et le changement de période de l'agenda (`beginWork`). Un lien dont un script empêche la
 *   navigation (ouvrir l'encadré « Supprimer ce client »…) ne la lance pas.
 * - Elle apparaît après 100 ms si l'écran n'est pas encore là, et part (fondu de 150 ms) dès que l'adresse
 *   affichée change ; « retour » du navigateur ou coupure du réseau : elle part aussi.
 * - Même lien rappuyé pendant l'attente : l'appui est arrêté ici, avant Next.js (une seule navigation, CA3) ;
 *   un autre lien : le dernier compte, la barre continue.
 * - « Chargement… » (`common.loading`) lu une seule fois si l'attente dépasse une seconde ; zone vide au repos.
 * - Mouvement réduit : barre pleine et immobile. Sans JavaScript : rien n'est rendu (CA4).
 *
 * Placé une seule fois, dans la mise en page de l'espace (à l'intérieur du thème) : il reste en place d'un écran à
 * l'autre.
 */
export function NavigationProgress({ loadingLabel }: { loadingLabel: string }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const pageKey = pageKeyOf(pathname, search);
  const { phase, isAnnounced } = useSyncExternalStore(
    navigationProgress.subscribe,
    navigationProgress.getSnapshot,
    navigationProgress.getServerSnapshot,
  );
  const isHydrated = useIsHydrated();

  // Nouvel écran affiché (adresse changée) : fin de l'attente.
  useEffect(() => {
    navigationProgress.pageChanged(pageKey);
  }, [pageKey]);

  useEffect(() => {
    // Capture sur `window` : avant React et avant le lien de Next.js, qui ne voient pas un appui arrêté.
    function stopDuplicate(event: MouseEvent) {
      const target = targetOfClick(event);
      if (target === null || !navigationProgress.isDuplicate(target)) return;
      event.preventDefault();
      event.stopPropagation();
    }
    // Remontée jusqu'à `window`, après les scripts de la page : un lien `<a>` ordinaire que personne n'a arrêté
    // recharge la page. (Un lien de Next.js est arrêté par Next.js lui-même : `ProgressLink` le suit.)
    function followPlainLink(event: MouseEvent) {
      const target = targetOfClick(event);
      if (target !== null) navigationProgress.clickLink(target);
    }
    function handleCancel() {
      navigationProgress.cancelLink();
    }
    // Page rendue par le cache « précédent / suivant » du navigateur : on repart de zéro.
    function handlePageShow(event: PageTransitionEvent) {
      if (event.persisted) navigationProgress.cancelLink();
    }
    window.addEventListener("click", stopDuplicate, true);
    window.addEventListener("click", followPlainLink);
    window.addEventListener("popstate", handleCancel);
    window.addEventListener("offline", handleCancel);
    window.addEventListener("pageshow", handlePageShow);
    return () => {
      window.removeEventListener("click", stopDuplicate, true);
      window.removeEventListener("click", followPlainLink);
      window.removeEventListener("popstate", handleCancel);
      window.removeEventListener("offline", handleCancel);
      window.removeEventListener("pageshow", handlePageShow);
      navigationProgress.cancelLink();
    };
  }, []);

  const isBarRendered = phase === "shown" || phase === "leaving";

  return (
    <>
      {isBarRendered ? (
        <div
          data-testid="nav-progress"
          data-leaving={phase === "leaving" ? "" : undefined}
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[4px] overflow-hidden bg-primary-soft transition-opacity duration-150 data-leaving:opacity-0 motion-reduce:transition-none"
        >
          {/* Trait d'un tiers de la largeur ; en arabe, il court de droite à gauche (sens de la lecture). */}
          <div
            data-nav-progress-trait=""
            className="absolute inset-y-0 start-0 w-1/3 bg-primary rtl:[--nav-progress-direction:-1] motion-safe:animate-nav-progress motion-reduce:w-full"
          />
        </div>
      ) : null}
      {/* Annonce au lecteur d'écran : vide au repos, « Chargement… » après une seconde d'attente. */}
      <p
        role="status"
        className="sr-only"
        data-nav-progress-status=""
        data-ready={isHydrated ? "" : undefined}
      >
        {isAnnounced ? loadingLabel : ""}
      </p>
    </>
  );
}
