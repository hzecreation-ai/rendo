import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { AlertIcon } from "./icons";

/** Ce qui entoure le champ : étiquette, aide, erreur et compteur (communs à `TextField` et `WrappingTextField`). */
export interface FieldFrameProps {
  id: string;
  /**
   * Étiquette toujours visible au-dessus du champ (jamais un simple texte grisé dans le champ). Peut contenir une
   * précision plus discrète, par ex. « (facultatif) », qui fait partie de l'étiquette.
   */
  label: ReactNode;
  /** Aide sous le champ, reliée à lui ; peut commencer par une icône décorative (« œil barré » de P2). */
  hint?: ReactNode;
  /** Message d'erreur sous le champ ; le champ passe en erreur (bord framboise, `aria-invalid`). */
  error?: string;
  /** Compteur de caractères sous l'aide (« 52 caractères sur 60 »), déjà traduit ; absent s'il est vide. */
  counter?: string;
  className?: string;
}

export interface TextFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "dir" | "id">, FieldFrameProps {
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
}

/** Identifiants reliés au champ par `aria-describedby` : l'erreur, puis l'aide, puis le compteur. */
export function describedByFor({
  id,
  hint,
  error,
  counter,
}: Pick<FieldFrameProps, "id" | "hint" | "error" | "counter">): string | undefined {
  const ids = [error ? `${id}-error` : "", hint ? `${id}-hint` : "", counter ? `${id}-counter` : ""];
  return ids.filter(Boolean).join(" ") || undefined;
}

/** Classes du champ lui-même : bord, fond, hauteur minimale de 52 px, état en erreur. */
export const FIELD_CONTROL_CLASS_NAME = [
  "min-h-13 w-full rounded-control border-[1.5px] border-border-input bg-surface px-3.5 text-text",
  "focus-visible:outline-offset-2 aria-invalid:border-2 aria-invalid:border-danger",
].join(" ");

/**
 * Cadre d'un champ (maquette « Éléments de base », partie 8) : étiquette, puis le champ, puis l'erreur, l'aide et
 * le compteur. L'erreur vient en premier, à l'écran comme pour le lecteur d'écran (maquette P2, partie 7).
 */
export function FieldFrame({
  id,
  label,
  hint,
  error,
  counter,
  className,
  children,
}: FieldFrameProps & { children: ReactNode }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ""}`}>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="flex items-start gap-1.5 text-message font-semibold text-danger">
          <AlertIcon className="mt-[0.15em]" />
          <span>{error}</span>
        </p>
      ) : null}
      {hint ? (
        <p id={`${id}-hint`} className="text-small text-text-muted">
          {hint}
        </p>
      ) : null}
      {counter ? (
        <p id={`${id}-counter`} className="text-end text-small text-text-muted">
          {counter}
        </p>
      ) : null}
    </div>
  );
}

/** Champ de saisie d'une ligne avec étiquette, message d'erreur, aide et compteur reliés. */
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
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error} counter={counter} className={className}>
      <input
        {...props}
        id={id}
        dir={textDirection}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedByFor({ id, hint, error, counter })}
        className={[
          FIELD_CONTROL_CLASS_NAME,
          "py-2",
          textDirection === "ltr" ? "rtl:text-end" : "",
          inputClassName ?? "",
        ].join(" ")}
      />
    </FieldFrame>
  );
}
