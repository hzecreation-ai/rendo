"use client";

import { type AppLocale, textDirection } from "@rdv/i18n";
import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useIsBarSticky, useIsOnline } from "../../../../../components/browser-state";
import { buttonClassName } from "../../../../../components/ui/button";
import { ChatIcon, CheckIcon, CopyIcon, ShareIcon } from "../../../../../components/ui/icons";
import { Message } from "../../../../../components/ui/message";
import { displayedLinkOf, splitAroundLink, whatsAppShareUrl } from "../../../../../pro-link/booking-link";

export interface LinkShareLabels {
  linkLabel: string;
  shareWhatsApp: string;
  shareWhatsAppHint: string;
  copy: string;
  copied: string;
  copyFailed: string;
  preparedMessage: string;
  shareOther: string;
  offline: string;
}

export interface LinkShareProps {
  labels: LinkShareLabels;
  /** Adresse complète de la page C1 (`https://…/{slug}`) : copiée et partagée telle quelle. */
  link: string;
  /**
   * Message prérempli (`proLink.shareMessage`), déjà traduit dans la langue du compte (`Professional.locale`, ticket
   * 045), qui peut différer de celle de l'interface ; le lien en dernier.
   */
  shareMessage: string;
  /** Langue du message prérempli : le message préparé affiché est isolé dans sa langue et son sens d'écriture. */
  shareMessageLocale: AppLocale;
  /** Titre et phrase d'introduction (avant le lien). */
  top: ReactNode;
  /** Information « pas encore de créneaux », sous l'introduction. */
  notice?: ReactNode;
  /** Astuce (après le message préparé). */
  bottom: ReactNode;
}

type CopyState = "idle" | "copied" | "failed";

/** Partage du téléphone disponible, sur un écran tactile seulement (jamais sur ordinateur, maquette P4, critère 5). */
function canShareFromPhone(): boolean {
  return typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches;
}

const subscribeToNothing = () => () => {};

/** Dernier recours quand le presse-papiers moderne manque ou refuse (page servie sans https, vieux navigateur). */
function copyWithSelection(text: string): boolean {
  // Le champ caché prend le focus le temps de la copie : il est rendu ensuite (clavier, lecteur d'écran).
  const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.append(field);
  field.select();
  let isCopied = false;
  try {
    isCopied = document.execCommand("copy");
  } catch {
    isCopied = false;
  }
  field.remove();
  previousFocus?.focus();
  return isCopied;
}

/**
 * Le lien, « Partager sur WhatsApp », « Copier le lien » et le message préparé (écran P4, ticket 011 ; maquette
 * `p4-votre-lien.md`). Ordre du code = ordre de lecture : titre, phrase, lien, les deux boutons, message préparé,
 * « Partager autrement », astuce. Sur téléphone, quand l'écran est assez haut (règle des 30 em), les deux
 * boutons sont affichés dans une barre fixée en bas, sans changer cet ordre ; sinon (police à 200 %, sans
 * JavaScript), ils suivent le lien.
 */
export function LinkShare({
  labels,
  link,
  shareMessage,
  shareMessageLocale,
  top,
  notice,
  bottom,
}: LinkShareProps) {
  const isBarSticky = useIsBarSticky();
  const isOnline = useIsOnline();
  const isShareOtherShown = useSyncExternalStore(subscribeToNothing, canShareFromPhone, () => false);
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const linkRef = useRef<HTMLParagraphElement>(null);

  // « Lien copié » redevient « Copier le lien » au geste suivant (appui ou touche).
  useEffect(() => {
    if (copyState !== "copied") return;
    const reset = () => setCopyState("idle");
    document.addEventListener("pointerdown", reset, { capture: true, once: true });
    document.addEventListener("keydown", reset, { capture: true, once: true });
    return () => {
      document.removeEventListener("pointerdown", reset, { capture: true });
      document.removeEventListener("keydown", reset, { capture: true });
    };
  }, [copyState]);

  // Copie refusée : le lien complet est affiché et sélectionné en entier, prêt à être copié à la main.
  useEffect(() => {
    const element = linkRef.current;
    if (copyState !== "failed" || !element) return;
    element.focus();
    const selection = window.getSelection();
    selection?.removeAllRanges();
    const range = document.createRange();
    range.selectNodeContents(element);
    selection?.addRange(range);
  }, [copyState]);

  async function copyLink() {
    let isCopied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(link);
        isCopied = true;
      }
    } catch {
      isCopied = false;
    }
    if (!isCopied) isCopied = copyWithSelection(link);
    setCopyState(isCopied ? "copied" : "failed");
  }

  function shareOther() {
    // Fenêtre fermée sans partager, ou partage refusé : rien à dire, le professionnel est revenu sur l'écran.
    navigator.share({ text: shareMessage }).catch(() => undefined);
  }

  const parts = splitAroundLink(shareMessage, link);
  const hintId = "pro-link-whatsapp-hint";
  const isCopied = copyState === "copied";

  return (
    <main
      className={[
        "flex w-full flex-1 flex-col gap-5 px-4 pt-4",
        isBarSticky ? "pb-0" : "pb-6",
        "min-[56em]:mx-auto min-[56em]:max-w-[40rem] min-[56em]:px-10 min-[56em]:pt-10 min-[56em]:pb-12",
      ].join(" ")}
    >
      {top}
      {isOnline ? null : <Message variant="offline">{labels.offline}</Message>}
      {notice}
      <div className="flex flex-col gap-1.5 rounded-card border border-border bg-surface p-5 shadow-card">
        <p className="text-small font-semibold text-text-muted">{labels.linkLabel}</p>
        <p
          ref={linkRef}
          id="pro-link-url"
          tabIndex={copyState === "failed" ? -1 : undefined}
          className={[
            "text-[1.25em] leading-snug font-semibold text-primary-text select-all [overflow-wrap:anywhere]",
            copyState === "failed" ? "rounded-sm bg-primary-soft" : "",
          ].join(" ")}
        >
          {/* Toujours de gauche à droite, même en arabe. Après une copie refusée : l'adresse complète. */}
          <bdi dir="ltr">{copyState === "failed" ? link : displayedLinkOf(link)}</bdi>
        </p>
      </div>
      {copyState === "failed" ? <Message variant="error">{labels.copyFailed}</Message> : null}
      <div
        className={[
          "flex flex-col gap-2",
          isBarSticky
            ? "sticky bottom-[var(--pro-tab-bar-height,0px)] order-last -mx-4 mt-auto border-t border-border bg-surface px-4 pt-3 pb-4"
            : "",
          "min-[56em]:static! min-[56em]:order-none min-[56em]:mx-0 min-[56em]:mt-0 min-[56em]:flex-row",
          "min-[56em]:flex-wrap min-[56em]:gap-3 min-[56em]:border-0 min-[56em]:bg-transparent min-[56em]:p-0",
        ].join(" ")}
      >
        <a
          href={whatsAppShareUrl(shareMessage)}
          target="_blank"
          rel="noopener noreferrer"
          aria-describedby={hintId}
          className={`${buttonClassName({ isBlock: true })} min-[56em]:inline-flex min-[56em]:w-auto`}
        >
          <ChatIcon />
          {labels.shareWhatsApp}
        </a>
        <span id={hintId} hidden>
          {labels.shareWhatsAppHint}
        </span>
        <button
          type="button"
          onClick={copyLink}
          className={[
            buttonClassName({ variant: "secondary", isBlock: true }),
            "min-[56em]:inline-flex min-[56em]:w-auto",
            isCopied ? "border-success! text-success!" : "",
          ].join(" ")}
        >
          {isCopied ? <CheckIcon /> : <CopyIcon />}
          {isCopied ? labels.copied : labels.copy}
        </button>
        <p role="status" className="sr-only">
          {isCopied ? labels.copied : ""}
        </p>
      </div>
      <p className="text-small text-text-muted [overflow-wrap:anywhere]">
        {labels.preparedMessage}{" "}
        <q className="text-text [quotes:'«\a0'_'\a0»'] rtl:[quotes:'«'_'»']">
          {/* Guillemets de la langue de l'interface ; le message, dans la langue du compte (ticket 045). */}
          <bdi lang={shareMessageLocale} dir={textDirection(shareMessageLocale)}>
            {parts.before}
            <bdi dir="ltr">{parts.link}</bdi>
            {parts.after}
          </bdi>
        </q>
      </p>
      {isShareOtherShown ? (
        <button
          type="button"
          onClick={shareOther}
          className="inline-flex min-h-12 cursor-pointer items-center gap-1.5 self-start px-1 font-semibold text-primary-text underline underline-offset-[3px]"
        >
          <ShareIcon />
          {labels.shareOther}
        </button>
      ) : null}
      {bottom}
    </main>
  );
}
