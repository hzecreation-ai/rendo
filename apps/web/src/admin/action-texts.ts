import { ADMIN_TEXTS } from "./admin-texts";

/** Textes communs aux écrans d'action, envoyés au navigateur. `submit` : le bouton. */
export function toActionTexts(submit: string) {
  const { shared, code, setup, error } = ADMIN_TEXTS;
  return { shared, code, setup, changed: error.changed, submit };
}
