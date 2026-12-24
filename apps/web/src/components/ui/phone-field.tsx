import { groupMoroccanMobileInput } from "@rdv/domain";
import type { InputHTMLAttributes, Ref } from "react";
import { FieldFrame, type FieldFrameProps, TextField, describedByFor } from "./text-field";

export interface PhoneFieldProps
  extends
    Omit<InputHTMLAttributes<HTMLInputElement>, "dir" | "id" | "prefix" | "type" | "inputMode">,
    Omit<FieldFrameProps, "counter" | "className"> {
  /**
   * Indicatif affiché devant le numéro, hors du champ, fixe et caché au lecteur d'écran (« +212 » de P1, P2 et P9).
   * Avec lui, un mobile marocain complet se regroupe par paires à la sortie du champ (ticket 040-y). Sans lui (C2, C6,
   * C7), le numéro porte son indicatif, peut être étranger et n'est jamais modifié.
   */
  prefix?: string;
  /** Accès au champ (pour y placer le focus et lire sa valeur). */
  ref?: Ref<HTMLInputElement>;
  /** Classes de plus pour le champ lui-même (par ex. l'espacement des chiffres de P2). */
  inputClassName?: string;
}

/**
 * Champ d'un numéro de téléphone, commun à P1, P2, P9, C2, C6 et C7. Le numéro se lit en entier à 320 px avec la
 * police à 200 % (BUG-033), sans mesure en JavaScript, et rien ne change à police normale :
 * - marges du champ plafonnées à 14 px : elles ne grandissent pas avec la police ;
 * - avec `prefix`, sous 16 em de large, l'indicatif passe au-dessus du numéro, dans le même cadre et sans trait. `em` :
 *   la largeur se compte en taille de texte, donc la police agrandie compte (une requête `@media` l'ignorerait) ;
 * - sans `prefix`, le numéro ne peut pas être coupé en deux lignes : les chiffres du champ seul s'ajustent à sa largeur.
 * - sous 16 em aussi, la marge du côté où le numéro finit (à droite ; à gauche sans `prefix` en arabe) passe à 4 px :
 *   rien ne bouge à l'écran, et le numéro tient encore dans une police plus large (police de secours ou du téléphone).
 *
 * Le conteneur `phone` de ces deux règles est l'enveloppe du champ (étiquette et aide comprises, même largeur) : un
 * élément ne répond pas à sa propre requête.
 */
export function PhoneField({
  id,
  label,
  hint,
  error,
  prefix,
  ref,
  inputClassName = "",
  onBlur,
  ...props
}: PhoneFieldProps) {
  if (!prefix) {
    return (
      <TextField
        {...props}
        ref={ref}
        id={id}
        label={label}
        hint={hint}
        error={error}
        onBlur={onBlur}
        type="tel"
        inputMode="tel"
        textDirection="ltr"
        className="@container/phone"
        // `!` : l'emporte sur la marge commune des champs (`px-3.5`).
        inputClassName={[
          "px-[min(0.875rem,14px)]! text-[length:min(1rem,8.75cqi)] tabular-nums",
          "@max-[16em]/phone:pe-[4px]! rtl:@max-[16em]/phone:ps-[4px]! rtl:@max-[16em]/phone:pe-[14px]!",
          inputClassName,
        ].join(" ")}
      />
    );
  }
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error} className="@container/phone">
      {/* Toujours de gauche à droite, même en arabe ; bord et contour de focus entourent l'indicatif et le numéro. */}
      <div
        dir="ltr"
        className={[
          "flex min-h-13 items-stretch rounded-control bg-surface @max-[16em]/phone:flex-col",
          "focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus",
          error ? "border-2 border-danger" : "border-[1.5px] border-border-input",
        ].join(" ")}
      >
        <span
          aria-hidden="true"
          className={[
            "flex shrink-0 items-center border-e border-border ps-[min(0.875rem,14px)] pe-2.5",
            "font-semibold text-text-muted tabular-nums",
            "@max-[16em]/phone:border-e-0 @max-[16em]/phone:pt-2",
          ].join(" ")}
        >
          {prefix}
        </span>
        <input
          {...props}
          ref={ref}
          id={id}
          type="tel"
          inputMode="tel"
          dir="ltr"
          onBlur={(event) => {
            // Écrit directement dans le champ (non piloté).
            const input = event.currentTarget;
            const grouped = groupMoroccanMobileInput(input.value);
            if (grouped !== input.value) input.value = grouped;
            onBlur?.(event);
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedByFor({ id, hint, error })}
          className={[
            "min-w-0 flex-1 rounded-e-control bg-transparent px-[min(0.875rem,14px)] py-2 text-start text-text",
            "tabular-nums focus-visible:outline-none",
            "@max-[16em]/phone:min-h-[48px] @max-[16em]/phone:flex-none @max-[16em]/phone:pt-1 @max-[16em]/phone:pe-[4px]",
            inputClassName,
          ].join(" ")}
        />
      </div>
    </FieldFrame>
  );
}
