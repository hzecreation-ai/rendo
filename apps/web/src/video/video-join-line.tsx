"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { VideoIcon } from "../components/ui/icons";
import { openingRefreshPlan } from "./video-join-timing";

/**
 * Phrase de la visio sur C4 et P6 (ticket 022-d ; maquette `c5-visio.md`, partie 2.5, critère 15) : « La visio
 * ouvrira à {heure}, sur cette page. » avant l'ouverture, « La visio est ouverte. » pendant la fenêtre.
 *
 * Une page restée ouverte se met à jour seule à l'heure d'ouverture : `msUntilOpen` est calculé par le **serveur**
 * (heure du serveur, jamais l'horloge du téléphone, qui peut être fausse) ; la minuterie redemande alors la page
 * (`router.refresh`), qui montre « Rejoindre la visio ». Si la demande échoue (réseau faible), la page la refait toutes
 * les 30 s et au retour du réseau, jusqu'à voir la fenêtre ouverte, jamais au-delà de la fermeture. La phrase est dans une zone `role="status"` qui reste en
 * place : son nouveau texte est annoncé par le lecteur d'écran, sans déplacer le focus. Une page mise en veille
 * (téléphone) vérifie l'heure à son retour au premier plan. Sans JavaScript : au prochain chargement.
 */
export function VideoJoinLine({
  msUntilOpen,
  msUntilClose = null,
  children,
  className = "",
  iconClassName = "@max-[20em]:hidden",
}: {
  /** Délai jusqu'à l'ouverture, donné par le serveur ; `null` quand la fenêtre est ouverte. */
  msUntilOpen: number | null;
  /** Délai jusqu'à la fermeture de la fenêtre, donné par le serveur (borne des nouvelles demandes). */
  msUntilClose?: number | null;
  children: ReactNode;
  className?: string;
  /** Icône masquée sur un cadre très étroit : requête de conteneur de la page (C4 : sans nom ; P6 : `/frame`). */
  iconClassName?: string;
}) {
  const router = useRouter();

  useEffect(() => {
    const plan = openingRefreshPlan(msUntilOpen, msUntilClose);
    if (plan === null) return;
    const startedAt = Date.now();
    const isDue = () => Date.now() - startedAt >= plan.firstDelayMs;
    const isOver = () => Date.now() - startedAt >= plan.stopAfterMs;
    let retry: number | undefined;
    const refresh = () => {
      if (isOver()) {
        window.clearInterval(retry);
        return;
      }
      // Hors ligne, `router.refresh` échoue et Next.js recharge toute la page (page d'erreur du navigateur, qui ne
      // revient pas) : on attend le retour du réseau (`online`) ou l'essai suivant (seconde passe de la revue + QA).
      if (!navigator.onLine) return;
      router.refresh();
    };
    // Tant que la page n'est pas remise à jour (la nouvelle page arrête tout : `msUntilOpen` change).
    const first = window.setTimeout(() => {
      refresh();
      retry = window.setInterval(refresh, plan.retryEveryMs);
    }, plan.firstDelayMs);
    const onWake = () => {
      if (document.visibilityState === "visible" && isDue()) refresh();
    };
    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("online", onWake);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(retry);
      document.removeEventListener("visibilitychange", onWake);
      window.removeEventListener("online", onWake);
    };
  }, [msUntilOpen, msUntilClose, router]);

  return (
    <p role="status" data-video-line="" className={`flex items-start gap-2.5 leading-snug ${className}`}>
      <VideoIcon className={`mt-[0.1em] shrink-0 text-primary-text ${iconClassName}`} />
      <span>{children}</span>
    </p>
  );
}
