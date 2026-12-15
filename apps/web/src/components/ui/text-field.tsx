import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { AlertIcon } from "./icons";

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "dir"> {
  id: string;
  /**
   * Étiquette toujours visible au-dessus du champ (jamais un simple texte grisé dans le champ). Peut contenir une
   * précision plus discrète, par ex. « (facultatif) », qui fait partie de l'étiquette.
   */
  label: ReactNode;
  /** Aide sous le champ. */
  hint?: string;
  /** Message d'erreur sous le champ ; le champ passe en erreur (bord framboise, `aria-invalid`). */
  error?: string;
  /**
   * Sens d'écriture du texte saisi :
   * - `auto` (par défaut) pour un nom : un nom arabe s'écrit de droite à gauche même dans la page française ;
   * - `ltr` pour une adresse e-mail, un lien, un code : toujours de gauche à droite, aligné au début
   *   du champ (à droite) dans une page arabe.
   */
  textDirection?: "auto" | "ltr";
  /** Accès au champ (pour y placer le focus). */
  ref?: Ref<HTMLInputElement>;
  /** Classes de plus pour le champ lui-même (par ex. le grand champ du code de connexion). */
  inputClassName?: string;
  /** Compteur de caractères sous l'aide (« 52 caractères sur 60 »), déjà traduit ; absent s'il est vide. */
  counter?: string;
}

/**
 * Champ de saisie avec étiquette, message d'erreur, aide et compteur reliés (maquette « Éléments de base »,
 * partie 8). L'erreur vient en premier, à l'écran comme pour le lecteur d'écran (maquette P2, partie 7).
 */
export function TextField({
  id,
  label,
  hint,
  error,
  textDirection = "auto",
  className,
  inputClassName,
  counter,
  ...props
}: TextFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const counterId = counter ? `${id}-counter` : undefined;
  const describedBy = [errorId, hintId, counterId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ""}`}>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <input
        {...props}
        id={id}
        dir={textDirection}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={[
          "min-h-13 w-full rounded-control border-[1.5px] border-border-input bg-surface px-3.5 py-2 text-text",
          "focus-visible:outline-offset-2 aria-invalid:border-2 aria-invalid:border-danger",
          textDirection === "ltr" ? "rtl:text-end" : "",
          inputClassName ?? "",
        ].join(" ")}
      />
      {error ? (
        <p id={errorId} className="flex items-start gap-1.5 text-message font-semibold text-danger">
          <AlertIcon className="mt-[0.15em]" />
          <span>{error}</span>
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className="text-small text-text-muted">
          {hint}
        </p>
      ) : null}
      {counter ? (
        <p id={counterId} className="text-end text-small text-text-muted">
          {counter}
        </p>
      ) : null}
    </div>
  );
}
