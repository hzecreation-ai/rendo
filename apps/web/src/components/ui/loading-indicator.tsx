import { Spinner } from "./button";

/** Signes de fin collés au dernier caractère : jamais seuls au début d'une ligne. */
const TRAILING_MARKS = /[….]+$/u;

/** Lettre arabe : elle se lie à ses voisines ; coupée entre deux éléments, la liaison est gardée par un ZWJ. */
const JOINING_LETTER = /^\p{Script=Arabic}/u;
const ZERO_WIDTH_JOINER = "\u200d";

/**
 * Coupe le libellé en deux : le début, et la fin insécable (dernier caractère et points de suspension).
 * « Chargement… » → « Chargemen » + « t… ». Sans point final : tout le libellé dans le début. En arabe, un
 * liant sans largeur (ZWJ) de chaque côté de la coupure garde la forme liée des lettres.
 */
export function splitLoadingLabel(label: string): { head: string; tail: string } {
  const marks = TRAILING_MARKS.exec(label)?.[0] ?? "";
  if (!marks) return { head: label, tail: "" };
  const body = label.slice(0, label.length - marks.length);
  const graphemes = [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(body)].map(
    (part) => part.segment,
  );
  const last = graphemes.pop() ?? "";
  // « جارٍ التحميل… » : la dernière lettre garde sa forme liée malgré la coupure entre deux éléments.
  const joiner = JOINING_LETTER.test(last) && graphemes.length > 0 ? ZERO_WIDTH_JOINER : "";
  return { head: graphemes.join("") + joiner, tail: `${joiner}${last}${marks}` };
}

/**
 * Chargement en cours (ticket 032-b, CA11) : icône qui tourne et texte (`common.loading`, déjà traduit), annoncé
 * au lecteur d'écran (`role="status"`). À utiliser partout au lieu de recopier l'icône et le texte.
 *
 * Le texte passe à la ligne entre les mots ; un mot plus large que l'écran (320 px, police à 200 %, police large
 * comme Readex Pro) se coupe, mais les points de suspension restent collés à la lettre qui les précède : ils ne
 * se retrouvent jamais seuls sur une ligne. Composant serveur ou client, sans script.
 */
export function LoadingIndicator({ label, className }: { label: string; className?: string }) {
  const { head, tail } = splitLoadingLabel(label);
  return (
    <p role="status" className={`flex items-center gap-2 text-text-muted ${className ?? ""}`}>
      <Spinner />
      <span className="min-w-0 [overflow-wrap:anywhere]">
        {head}
        {tail && <span className="whitespace-nowrap">{tail}</span>}
      </span>
    </p>
  );
}
