import { type AppLocale, MESSAGES, textDirection } from "@rdv/i18n";
import { createTranslator } from "next-intl";
import { WORDMARKS } from "../components/product-wordmark";
import { LOGO_DOT, LOGO_LOOP_PATH } from "../landing/logo-symbol";
import { OFFLINE_PAGE_COLORS as C } from "../styles/themes/offline-page-colors";

/**
 * Page « hors ligne » (ticket 023 ; maquette validée `site-installable.md`, partie 2.1, décision 52 ; ADR 009).
 *
 * Document HTML complet, construit **à la fabrication du site** par une fonction pure, et servi deux fois :
 * - écrit dans le code du service worker (`/sw.js`), qui le rend quand une page entière ne peut pas s'ouvrir faute
 *   de réseau ; rien n'est gardé dans le stockage du navigateur ;
 * - à l'adresse visible `/hors-ligne` (`noindex`), pour les tests, les captures et le bouton « Réessayer ».
 *
 * Identité du produit (crème, prune), jamais un thème : le service worker ne sait pas à qui est la page demandée.
 * Français puis arabe sur la même page (il ne lit pas la langue choisie). Aucune ressource externe : styles et script
 * en ligne, logo et dessin en SVG dans la page, polices du téléphone (Georgia, Times ; Noto Naskh Arabic seulement
 * si elle est déjà installée). Le script ne garde rien : il vérifie le réseau et recharge la page demandée.
 *
 * Deux cas (BUG-052), selon `navigator.onLine` : le téléphone est hors connexion, ou il se dit connecté et c'est Rendo
 * qui n'a pas répondu (« injoignable »). Les textes des deux cas sont dans la page (`data-when`) ; l'attribut
 * `data-state` de `<html>` dit lequel afficher. Sans JavaScript, il est absent : cas « hors connexion ».
 */

/** Langues de la page, dans l'ordre d'affichage (le français est le `h1`). */
export const OFFLINE_PAGE_LOCALES = ["fr", "ar"] as const satisfies readonly AppLocale[];

/** Adresse visible de la page, aussi interrogée par « Réessayer » (`HEAD`, sans cache). */
export const OFFLINE_PAGE_PATH = "/hors-ligne";

/** Textes d'une langue (clés `offline.*`, fixées par le PO dans le ticket 023). */
export interface OfflineTexts {
  title: string;
  body: string;
  auto: string;
  retry: string;
  retrying: string;
  stillOffline: string;
  /** BUG-052 : textes du cas « injoignable » (`retry` et `retrying` servent dans les deux cas). */
  unreachableTitle: string;
  unreachableBody: string;
  stillUnreachable: string;
}

export interface OfflinePageTexts {
  /** `offline.pageTitle` : titre de l'onglet, le même dans les deux langues. */
  pageTitle: string;
  /** `offline.unreachablePageTitle` : titre de l'onglet dans le cas « injoignable » (BUG-052). */
  unreachablePageTitle: string;
  /** `product.name` en français (« Rendo ») : nom lisible par la machine du logo. */
  productName: string;
  blocks: Record<(typeof OFFLINE_PAGE_LOCALES)[number], OfflineTexts>;
}

/** Textes tirés des fichiers de traduction (aucune requête : la page est construite à la fabrication). */
export function loadOfflinePageTexts(): OfflinePageTexts {
  const translatorOf = (locale: AppLocale) =>
    createTranslator({ locale, messages: MESSAGES[locale], namespace: "offline" });
  const textsOf = (locale: AppLocale): OfflineTexts => {
    const t = translatorOf(locale);
    return {
      title: t("title"),
      body: t("body"),
      auto: t("auto"),
      retry: t("retry"),
      retrying: t("retrying"),
      stillOffline: t("stillOffline"),
      unreachableTitle: t("unreachableTitle"),
      unreachableBody: t("unreachableBody"),
      stillUnreachable: t("stillUnreachable"),
    };
  };
  const tProduct = createTranslator({ locale: "fr", messages: MESSAGES.fr, namespace: "product" });
  return {
    pageTitle: translatorOf("fr")("pageTitle"),
    unreachablePageTitle: translatorOf("fr")("unreachablePageTitle"),
    productName: tProduct("name"),
    blocks: { fr: textsOf("fr"), ar: textsOf("ar") },
  };
}

/** Échappe un texte pour le HTML (contenu et attributs entre guillemets doubles). */
export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Texte d'un bloc arabe, échappé, avec chaque mot en lettres latines (« Wi-Fi », « Rendo ») isolé dans `<bdi>` : il garde
 * son sens d'écriture sans déranger la phrase (ticket 023, BUG-052).
 */
function isolateLatinWords(escapedText: string): string {
  return escapedText.replace(/[A-Za-z][A-Za-z0-9-]*/g, (word) => `<bdi>${word}</bdi>`);
}

const symbolSvg = (className: string, strokeWidth: number) =>
  `<svg class="${className}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">` +
  `<path d="${LOGO_LOOP_PATH}" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<circle cx="${LOGO_DOT.cx}" cy="${LOGO_DOT.cy}" r="${LOGO_DOT.r}" fill="currentColor"/></svg>`;

/** Dessin de la page : le trait du logo interrompu en pointillé autour d'un point vide (« le lien est coupé »). */
const DRAWING_SVG =
  `<svg class="drawing" viewBox="0 0 64 64" aria-hidden="true" focusable="false">` +
  `<path d="${LOGO_LOOP_PATH}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-dasharray="5 6"/>` +
  `<circle cx="${LOGO_DOT.cx}" cy="${LOGO_DOT.cy}" r="${LOGO_DOT.r}" fill="none" stroke-width="1.5" stroke-dasharray="2.5 3" class="drawing-dot"/></svg>`;

const noticeIconSvg = (shapes: string) =>
  `<svg class="notice-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${shapes}</svg>`;

/** Pictogrammes de l'encadré gris, décoratifs : « pas de réseau » (planche 1b), ou celui d'`InfoIcon` (BUG-052). */
const NOTICE_ICONS = {
  offline: noticeIconSvg(
    '<path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 4.2-2.4M19 13a10 10 0 0 0-2.3-1.6M2 9.5a15 15 0 0 1 4.3-2.8M22 9.5A15 15 0 0 0 11 5.6M12 20h.01"/>',
  ),
  unreachable: noticeIconSvg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5v.01"/>'),
};

const wordmark = WORDMARKS.fr;
const WORDMARK_SVG =
  `<svg class="wordmark" viewBox="${wordmark.viewBox}" aria-hidden="true" focusable="false" fill="currentColor" ` +
  `style="width:${wordmark.widthEm}em;height:${wordmark.heightEm}em"><path d="${wordmark.d}"/></svg>`;

const STYLES = `
*,*::before,*::after{box-sizing:border-box}
html{color-scheme:light;background:${C.background}}
body{margin:0;min-height:100dvh;display:flex;flex-direction:column;background:${C.background};color:${C.text};font-family:system-ui,"Segoe UI",Tahoma,"Noto Sans Arabic",Arial,sans-serif;font-size:1rem;line-height:1.55;overflow-wrap:anywhere;-webkit-text-size-adjust:100%}
h1,h2,p{margin:0}
bdi{white-space:nowrap}
html:not([data-state="unreachable"]) [data-when="unreachable"],html[data-state="unreachable"] [data-when="offline"]{display:none}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
header{display:flex;align-items:center;min-height:3.5rem;padding:.5rem 1rem;border-bottom:1px solid ${C.border}}
.logo{display:inline-flex;align-items:center;gap:.55em;font-size:1.25rem;color:${C.logoText};direction:ltr}
.logo-mark{width:1.6em;height:1.6em;min-width:24px;min-height:24px;flex:none;color:${C.logoMark}}
.wordmark{flex:none}
main{flex:1;display:flex;flex-direction:column;align-items:center;gap:1.5rem;padding:1.5rem 1.25rem 2.5rem}
.drawing{width:88px;height:88px;flex:none;color:${C.primary}}
.drawing-dot{stroke:${C.borderInput}}
.blocks{width:100%;max-width:34em;display:flex;flex-direction:column;gap:2rem}
.block{display:flex;flex-direction:column;gap:.75rem}
.block+.block{border-top:1px solid ${C.border};padding-top:2rem}
.block[lang="ar"]{line-height:1.75}
.title{font-family:Georgia,"Times New Roman",serif;font-weight:600;font-size:clamp(1.25rem,8vw,1.625rem);line-height:1.25;hyphens:auto}
.block[lang="ar"] .title{font-family:"Noto Naskh Arabic","Traditional Arabic","Times New Roman",serif;font-size:clamp(1.375rem,9vw,1.75rem);line-height:1.6}
.muted{color:${C.textMuted}}
.retry{display:flex;width:100%;min-height:3.25rem;align-items:center;justify-content:center;padding:.5rem clamp(.5rem,5vw,1.75rem);border:2px solid transparent;border-radius:999px;background:${C.primary};color:${C.onPrimary};font:inherit;font-weight:600;line-height:1.25;text-align:center;cursor:pointer}
.retry:hover{background:${C.primaryHover}}
.retry[aria-disabled="true"]{background:${C.disabledBackground};color:${C.disabledText};cursor:default}
:focus-visible{outline:3px solid ${C.focus};outline-offset:3px}
.status:empty{margin-top:-.75rem}
.notice{display:flex;gap:.625em;align-items:flex-start;padding:.75em .875em;border-radius:8px;border-inline-start:4px solid ${C.noticeBorder};background:${C.noticeBackground};color:${C.text};font-size:.9375em}
.notice-icon{width:1.25em;height:1.25em;flex:none;margin-top:.15em;fill:none;stroke:${C.noticeBorder};stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
@media (max-width:20em){.drawing{display:none}main{padding-inline:.75rem}header{padding-inline:.75rem}}
@media (min-width:56em){
header{padding:.5rem 2.5rem}
main{justify-content:center;padding:4.5rem 2.5rem 6.5rem}
.drawing{width:112px;height:112px}
.blocks{max-width:62em;flex-direction:row;gap:0}
.block{flex:1;padding:0 3rem}
.block+.block{border-top:0;padding-top:0}
.block:not(:last-child){border-inline-end:1px solid ${C.border}}
.title{font-size:2.125rem}
.block[lang="ar"] .title{font-size:2.25rem}
.retry{display:inline-flex;width:auto;align-self:flex-start}
}`;

/**
 * Script de l'en-tête (BUG-052) : choisit le cas affiché et le titre de l'onglet selon `navigator.onLine`. Il tourne
 * avant que le corps de la page existe : pas de clignotement d'un texte vers l'autre. Rappelé après un essai raté.
 */
const stateScript = (texts: OfflinePageTexts) => `var pageTitles = ${JSON.stringify({
  offline: texts.pageTitle,
  unreachable: texts.unreachablePageTitle,
})};
function showCurrentState() {
  var state = navigator.onLine ? "unreachable" : "offline";
  document.documentElement.setAttribute("data-state", state);
  document.title = pageTitles[state];
  return state;
}
showCurrentState();`;

/**
 * Script de la page (aucune donnée gardée) :
 * - retour du réseau (événement `online`) : la page demandée se recharge seule, une seule fois ;
 * - « Réessayer » : le bouton passe à « Nouvel essai… » (au moins une seconde), le réseau est vérifié par
 *   `HEAD /hors-ligne` sans cache ; s'il répond, la page demandée se recharge ; sinon, aucun rechargement,
 *   les textes passent au cas constaté après l'échec (`showCurrentState`), l'encadré gris s'affiche dans la zone
 *   `role="status"` du bloc touché et le focus reste sur le bouton.
 *   `navigator.onLine` seul n'est pas fiable : il choisit les textes, il ne décide jamais de recharger.
 */
const SCRIPT = `(function () {
  var isReloading = false;
  function reload() {
    if (isReloading) return;
    isReloading = true;
    location.reload();
  }
  window.addEventListener("online", reload);
  var NOTICE_ICONS = ${JSON.stringify(NOTICE_ICONS)};
  var statuses = document.querySelectorAll("[data-retry-status]");
  var buttons = document.querySelectorAll("button[data-retry]");
  Array.prototype.forEach.call(buttons, function (button) {
    var label = button.textContent;
    var status = document.getElementById(button.getAttribute("data-status-id"));
    button.addEventListener("click", function () {
      if (button.getAttribute("aria-disabled") === "true") return;
      button.setAttribute("aria-disabled", "true");
      button.textContent = button.getAttribute("data-retrying");
      Array.prototype.forEach.call(statuses, function (element) { element.textContent = ""; });
      var minimumWait = new Promise(function (resolve) { setTimeout(resolve, 1000); });
      var check = fetch(${JSON.stringify(OFFLINE_PAGE_PATH)}, { method: "HEAD", cache: "no-store" }).then(
        function () { return true; },
        function () { return false; }
      );
      Promise.all([check, minimumWait]).then(function (results) {
        if (results[0]) return reload();
        button.removeAttribute("aria-disabled");
        button.textContent = label;
        var state = showCurrentState();
        var notice = document.createElement("p");
        notice.className = "notice";
        notice.innerHTML = NOTICE_ICONS[state];
        var text = document.createElement("span");
        text.textContent = button.getAttribute("data-still-" + state);
        notice.appendChild(text);
        status.appendChild(notice);
      });
    });
  });
})();`;

function blockHtml(
  locale: (typeof OFFLINE_PAGE_LOCALES)[number],
  texts: OfflineTexts,
  index: number,
): string {
  const heading = index === 0 ? "h1" : "h2";
  const headingId = `offline-title-${locale}`;
  const statusId = `offline-status-${locale}`;
  const text = (value: string) =>
    locale === "ar" ? isolateLatinWords(escapeHtml(value)) : escapeHtml(value);
  return (
    `<section class="block" lang="${locale}" dir="${textDirection(locale)}" aria-labelledby="${headingId}">` +
    `<${heading} class="title" id="${headingId}">` +
    `<span data-when="offline">${text(texts.title)}</span>` +
    `<span data-when="unreachable">${text(texts.unreachableTitle)}</span></${heading}>` +
    `<p data-when="offline">${text(texts.body)}</p>` +
    `<p data-when="unreachable">${text(texts.unreachableBody)}</p>` +
    `<p class="muted" data-when="offline">${text(texts.auto)}</p>` +
    `<button type="button" class="retry" data-retry="" data-status-id="${statusId}" ` +
    `data-retrying="${escapeHtml(texts.retrying)}" data-still-offline="${escapeHtml(texts.stillOffline)}" ` +
    `data-still-unreachable="${escapeHtml(texts.stillUnreachable)}">` +
    `${escapeHtml(texts.retry)}</button>` +
    `<div class="status" id="${statusId}" role="status" data-retry-status=""></div>` +
    `</section>`
  );
}

/** Document HTML complet de la page « hors ligne », en français puis en arabe. */
export function buildOfflinePageHtml(texts: OfflinePageTexts): string {
  const blocks = OFFLINE_PAGE_LOCALES.map((locale, index) => blockHtml(locale, texts.blocks[locale], index));
  return [
    "<!doctype html>",
    '<html lang="fr" dir="ltr">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="robots" content="noindex, nofollow">',
    '<meta name="color-scheme" content="light">',
    `<meta name="theme-color" content="${C.background}">`,
    `<title>${escapeHtml(texts.pageTitle)}</title>`,
    `<style>${STYLES}</style>`,
    `<script>${stateScript(texts)}</script>`,
    "</head>",
    '<body data-theme="brand">',
    `<header><span class="logo">${symbolSvg("logo-mark", 5)}${WORDMARK_SVG}<span class="sr-only">${escapeHtml(texts.productName)}</span></span></header>`,
    `<main>${DRAWING_SVG}<div class="blocks">${blocks.join("")}</div></main>`,
    `<script>${SCRIPT}</script>`,
    "</body>",
    "</html>",
    "",
  ].join("\n");
}
