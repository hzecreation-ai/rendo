"use client";

import {
  type InputEvent,
  type KeyboardEvent,
  type Ref,
  type TextareaHTMLAttributes,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { useIsHydrated } from "../browser-state";
import { toSingleLineWithCaret } from "./single-line";
import { describedByFor, FIELD_CONTROL_CLASS_NAME, FieldFrame, type FieldFrameProps } from "./text-field";

export interface WrappingTextFieldProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "dir" | "id" | "rows">, FieldFrameProps {
  /** Accès au champ (pour y placer le focus et lire sa valeur). */
  ref?: Ref<HTMLTextAreaElement>;
}

/**
 * Champ d'une seule ligne de texte qui **passe à la ligne et grandit** au lieu de défiler de côté (ticket 049) :
 * le nom et le métier de P2 et P11 se lisent en entier même à 320 px avec une police à 200 %. À taille normale, un
 * texte court tient sur une ligne : le champ a la même allure qu'un `TextField`.
 *
 * C'est un `<textarea>` qui se comporte comme un champ d'une ligne :
 * - la touche Entrée envoie le formulaire (comme dans un champ d'une ligne) au lieu d'ajouter un retour à la ligne ;
 * - un retour à la ligne collé devient une espace (`toSingleLine`) ;
 * - `aria-multiline="false"` : le lecteur d'écran l'annonce comme un champ de texte simple ;
 * - la hauteur suit le texte par `field-sizing: content` ; sans elle (navigateurs plus anciens), un petit script
 *   fait de même. Sans JavaScript, le champ reste utilisable (il défile vers le bas) et le serveur remplace de toute
 *   façon les retours à la ligne par des espaces (`normalizeProfileText`).
 *
 * Le texte s'écrit dans son propre sens (`dir="auto"`) : un nom arabe de droite à gauche même dans la page française.
 */
export function WrappingTextField({
  id,
  label,
  hint,
  error,
  counter,
  className,
  ref,
  defaultValue,
  onInput,
  onKeyDown,
  ...props
}: WrappingTextFieldProps) {
  const fieldRef = useRef<HTMLTextAreaElement | null>(null);

  // BUG-056 : quand React prend la main sur un `<textarea>` prérempli, il y réécrit `defaultValue` et efface ce qui a
  // été tapé avant le chargement des scripts (pas dans un `<input>`). Pour ce seul rendu, on lui donne donc le texte
  // présent dans la page : il réécrit le même, curseur compris. Au rendu suivant, `defaultValue` redevient la valeur du
  // serveur (celle d'une remise à neuf du formulaire), sans toucher au texte tapé.
  const isHydrated = useIsHydrated();
  const typedBeforeScripts = isHydrated ? undefined : readFieldInPage(id);

  // Réunit la référence interne (hauteur) et celle du formulaire (focus, valeur).
  const setRefs = useCallback(
    (node: HTMLTextAreaElement | null) => {
      fieldRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  // Repli sans `field-sizing: content` : hauteur remise à celle du texte à chaque frappe et quand la largeur change
  // (rotation du téléphone, police agrandie).
  useEffect(() => {
    const field = fieldRef.current;
    if (!field || CSS.supports("field-sizing", "content")) return;
    fitHeight(field);
    let lastWidth = field.clientWidth;
    const observer = new ResizeObserver(() => {
      if (field.clientWidth === lastWidth) return;
      lastWidth = field.clientWidth;
      fitHeight(field);
    });
    observer.observe(field);
    return () => observer.disconnect();
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(event);
    // Entrée : envoi du formulaire, jamais un retour à la ligne (hors composition d'un clavier de saisie).
    if (event.key === "Enter" && !event.nativeEvent.isComposing && !event.defaultPrevented) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  const handleInput = (event: InputEvent<HTMLTextAreaElement>) => {
    const field = event.currentTarget;
    const fixed = toSingleLineWithCaret(field.value, field.selectionStart);
    if (fixed.value !== field.value) {
      // Écrit directement dans le champ (non piloté).
      field.value = fixed.value;
      field.setSelectionRange(fixed.caret, fixed.caret);
    }
    if (!CSS.supports("field-sizing", "content")) fitHeight(field);
    onInput?.(event);
  };

  return (
    <FieldFrame id={id} label={label} hint={hint} error={error} counter={counter} className={className}>
      <textarea
        {...props}
        defaultValue={typedBeforeScripts ?? defaultValue}
        ref={setRefs}
        id={id}
        rows={1}
        dir="auto"
        aria-multiline={false}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedByFor({ id, hint, error, counter })}
        onKeyDown={handleKeyDown}
        onInput={handleInput}
        className={[
          FIELD_CONTROL_CLASS_NAME,
          // Une ligne centrée dans les 52 px du champ, comme un `TextField` ; plus de lignes : le champ grandit.
          "block resize-none overflow-hidden py-[calc((3.25rem_-_3px_-_1lh)/2)] [overflow-wrap:anywhere]",
          "[field-sizing:content]",
        ].join(" ")}
      />
    </FieldFrame>
  );
}

/**
 * Texte du champ présent dans la page avant la prise en main ; rien sur le serveur. Rien non plus après un retour en
 * arrière : ce texte peut être un ancien brouillon remis par le navigateur, pas une frappe ; la valeur du serveur prime.
 */
function readFieldInPage(id: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const [navigation] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (navigation?.type === "back_forward") return undefined;
  const field = document.getElementById(id);
  return field instanceof HTMLTextAreaElement ? field.value : undefined;
}

/** Hauteur du champ ajustée à son texte (bords compris), pour les navigateurs sans `field-sizing`. */
function fitHeight(field: HTMLTextAreaElement) {
  field.style.height = "auto";
  field.style.height = `${field.scrollHeight + field.offsetHeight - field.clientHeight}px`;
}
