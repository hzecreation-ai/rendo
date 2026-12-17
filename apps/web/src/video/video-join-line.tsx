"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { VideoIcon } from "../components/ui/icons";
import { openingRefreshDelayMs } from "./video-join-timing";

/**
 * Phrase de la visio sur C4 et P6 (ticket 022-d ; maquette `c5-visio.md`, partie 2.5, critère 15) : « La visio
 * ouvrira à {heure}, sur cette page. » avant l'ouverture, « La visio est ouverte. » pendant la fenêtre.
 *
 * Une page restée ouverte se met à jour seule à l'heure d'ouverture : `msUntilOpen` est calculé par le **serveur**
 * (heure du serveur, jamais l'horloge du téléphone, qui peut être fausse) ; la minuterie redemande alors la page
 * (`router.refresh`), qui montre « Rejoindre la visio ». La phrase est dans une zone `role="status"` qui reste en
 * place : son nouveau texte est annoncé par le lecteur d'écran, sans déplacer le focus. Une page mise en veille
 * (téléphone) vérifie l'heure à son retour au premier plan. Sans JavaScript : au prochain chargement.
 */
export function VideoJoinLine({
  msUntilOpen,
  children,
  className = "",
  iconClassName = "@max-[20em]:hidden",
}: {
  /** Délai jusqu'à l'ouverture, donné par le serveur ; `null` quand la fenêtre est ouverte. */
  msUntilOpen: number | null;
  children: ReactNode;
  className?: string;
  /** Icône masquée sur un cadre très étroit : requête de conteneur de la page (C4 : sans nom ; P6 : `/frame`). */
  iconClassName?: string;
}) {
  const router = useRouter();

  useEffect(() => {
    const delayMs = openingRefreshDelayMs(msUntilOpen);
    if (delayMs === null) return;
    const deadline = Date.now() + delayMs;
    const timer = window.setTimeout(() => router.refresh(), delayMs);
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() >= deadline) router.refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [msUntilOpen, router]);

  return (
    <p role="status" data-video-line="" className={`flex items-start gap-2.5 leading-snug ${className}`}>
      <VideoIcon className={`mt-[0.1em] shrink-0 text-primary-text ${iconClassName}`} />
      <span>{children}</span>
    </p>
  );
}
