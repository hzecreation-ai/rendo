import type { EmailMessage } from "./email-sender";

const DIRECTIONS: Record<EmailMessage["locale"], "ltr" | "rtl"> = { fr: "ltr", ar: "rtl" };

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * Version HTML minimale d'un e-mail (ticket 012-b) : le texte simple, échappé, dans le sens de sa langue. Plusieurs
 * messageries affichent de gauche à droite un e-mail arabe en texte simple. Rien d'autre que le texte : ni image,
 * ni style, ni adresse distante.
 */
export function buildEmailHtml({ locale, text }: Pick<EmailMessage, "locale" | "text">): string {
  const escaped = text.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character] ?? character);
  return `<div dir="${DIRECTIONS[locale]}" lang="${locale}">${escaped.replace(/\r?\n/g, "<br>")}</div>`;
}
