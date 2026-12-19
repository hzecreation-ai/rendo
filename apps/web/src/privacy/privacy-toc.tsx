"use client";

import { type MouseEvent, useEffect, useRef, useState } from "react";

export type PrivacyTocItem = { id: string; label: string };

/** Hauteur de la fenêtre (en part) sous laquelle le titre d'une partie la rend « en cours ». */
const CURRENT_LINE_RATIO = 0.3;

/**
 * Sommaire de la page « Confidentialité » (ticket 037 ; maquette `confidentialite.md`, parties 2 et 6) : `nav`
 * nommée « Sur cette page ». La partie en cours porte `aria-current="true"` ; chaque lien envoie le focus sur le
 * titre de sa partie (le lecteur d'écran repart de là). Sans script, ce sont de simples ancres.
 *
 * Sur ordinateur (≥ 56 em), la page le place à côté du texte, collant ; sur téléphone, sous « En bref ».
 */
export function PrivacyToc({ title, items }: { title: string; items: readonly PrivacyTocItem[] }) {
  const [currentId, setCurrentId] = useState<string | null>(null);
  // Partie choisie dans le sommaire : elle reste « en cours » tant que son titre est en haut de l'écran (en bas de
  // page, le titre suivant peut aussi passer la ligne sans que le lecteur y soit).
  const chosenIdRef = useRef<string | null>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * CURRENT_LINE_RATIO;
      const chosen = chosenIdRef.current ? document.getElementById(chosenIdRef.current) : null;
      if (chosen) {
        const top = chosen.getBoundingClientRect().top;
        // En bas de page, le titre choisi ne peut pas monter jusqu'en haut : il suffit qu'il soit à l'écran.
        const isAtBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
        if (top >= -1 && (top <= line || (isAtBottom && top < window.innerHeight))) {
          setCurrentId(chosenIdRef.current);
          return;
        }
        chosenIdRef.current = null;
      }
      let found: string | null = null;
      for (const { id } of items) {
        const heading = document.getElementById(id);
        if (heading && heading.getBoundingClientRect().top <= line) found = id;
      }
      setCurrentId(found ?? items[0]?.id ?? null);
    };
    const schedule = () => {
      if (frame === 0) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  }, [items]);

  const goTo = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    const heading = document.getElementById(id);
    if (!heading) return;
    event.preventDefault();
    window.history.pushState(null, "", `#${id}`);
    chosenIdRef.current = id;
    // Titre amené en haut de l'écran (comme une ancre), puis focus sans autre défilement.
    heading.scrollIntoView({ block: "start" });
    heading.focus({ preventScroll: true });
    setCurrentId(id);
  };

  return (
    <nav
      aria-labelledby="sommaire"
      className="flex flex-col gap-1 min-[56em]:sticky min-[56em]:top-4 min-[56em]:self-start"
    >
      <h2 id="sommaire" className="mb-1 text-[0.9375rem] font-semibold text-text-muted">
        {title}
      </h2>
      <ul className="flex flex-col">
        {items.map(({ id, label }) => {
          const isCurrent = id === currentId;
          return (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={isCurrent ? "true" : undefined}
                onClick={(event) => goTo(event, id)}
                className={`flex min-h-12 items-center border-s-2 px-3 py-1 hyphens-auto ${
                  isCurrent
                    ? "border-primary font-semibold text-primary-text"
                    : "border-border text-text underline-offset-[3px] hover:underline"
                }`}
              >
                {label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
