"use client";

import { LOGIN_CODE_LENGTH, normalizeLoginCode } from "@rdv/domain";
import type { ClipboardEvent, FormEvent } from "react";
import { TextField, type TextFieldProps } from "../components/ui/text-field";

/**
 * Taille des chiffres bornée par la largeur de l'écran : les 6 chiffres tiennent à 320 px avec la police à 200 %
 * (QA 027-a, BUG-020). L'espacement (0,3 em) suit cette taille bornée : avec la police normale, l'aspect est celui
 * de la maquette sur toutes les largeurs (1,5 em et 0,3 em).
 */
export const CODE_INPUT_CLASS_NAME = "max-w-[11em] text-[min(1.5em,8.5vw)] tracking-[0.3em] tabular-nums";

// Code collé : « 482 915 », « 482-915 » ou en chiffres arabes deviennent 482915.
function handleCodePaste(event: ClipboardEvent<HTMLInputElement>) {
  event.preventDefault();
  const input = event.currentTarget;
  input.value = normalizeLoginCode(event.clipboardData.getData("text")).slice(0, LOGIN_CODE_LENGTH);
}

// Code tapé : seuls les chiffres restent (chiffres arabes convertis), 6 au plus.
function handleCodeInput(event: FormEvent<HTMLInputElement>) {
  const input = event.currentTarget;
  const normalized = normalizeLoginCode(input.value).slice(0, LOGIN_CODE_LENGTH);
  if (normalized !== input.value) input.value = normalized;
}

/**
 * Champ du code de connexion à 6 chiffres, commun à P1 (professionnel) et C6 (client) : grands chiffres de gauche
 * à droite, clavier numérique, code proposé par le téléphone, collage et saisie normalisés.
 */
export function CodeField(
  props: Omit<
    TextFieldProps,
    | "inputMode"
    | "autoComplete"
    | "autoCapitalize"
    | "spellCheck"
    | "textDirection"
    | "onPaste"
    | "onInput"
    | "inputClassName"
  >,
) {
  return (
    <TextField
      {...props}
      inputMode="numeric"
      autoComplete="one-time-code"
      autoCapitalize="off"
      spellCheck={false}
      textDirection="ltr"
      onPaste={handleCodePaste}
      onInput={handleCodeInput}
      inputClassName={CODE_INPUT_CLASS_NAME}
    />
  );
}
