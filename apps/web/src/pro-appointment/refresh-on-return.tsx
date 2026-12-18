"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Mise à jour de P6 au retour sur l'onglet (maquette `p6-rendez-vous.md`, partie 5 ; ticket 021-f) : la réponse du
 * client et l'état des messages peuvent changer pendant que la page est cachée. Au retour au premier plan, la page
 * est redemandée au serveur (`router.refresh`), sans déplacer le focus ni fermer une confirmation ouverte (l'état du
 * navigateur est gardé ; il ne change que si le rendez-vous a changé de statut). Hors ligne : rien (Next.js
 * rechargerait toute la page) ; au retour du réseau, si la page est visible. Rien à l'écran.
 */
export function RefreshOnReturn() {
  const router = useRouter();

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible" || !navigator.onLine) return;
      router.refresh();
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [router]);

  return null;
}
