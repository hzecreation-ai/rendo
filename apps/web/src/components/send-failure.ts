import { unstable_rethrow } from "next/navigation";
import { useMemo } from "react";
import { useIsHydrated } from "./browser-state";

/** Action serveur d'un formulaire à `useActionState` : état précédent et champs envoyés, nouvel état. */
export type FormStateAction<State> = (previous: State, formData: FormData) => Promise<State>;

/**
 * Enveloppe une action serveur pour qu'un envoi qui n'aboutit pas (BUG-011) devienne un état d'échec du formulaire
 * au lieu d'une erreur levée : réseau coupé alors que le navigateur se croit en ligne (réseau mobile qui décroche,
 * Wi-Fi sans Internet), réponse perdue, serveur injoignable ou réponse illisible. Sans cela, `useActionState`
 * relance l'erreur vers la page d'erreur et la saisie est perdue.
 *
 * Les redirections et « introuvable » de Next.js (`redirect()`, `notFound()`) passent par une erreur levée : elles
 * sont relancées telles quelles (`unstable_rethrow`), la navigation continue.
 */
export function catchSendFailure<State>(
  action: FormStateAction<State>,
  toFailedState: (previous: State, formData: FormData) => State,
): FormStateAction<State> {
  return async (previous, formData) => {
    try {
      return await action(previous, formData);
    } catch (error) {
      unstable_rethrow(error);
      return toFailedState(previous, formData);
    }
  };
}

/**
 * Action à donner à `useActionState` : l'action serveur telle quelle dans la page rendue par le serveur et pendant
 * la prise en main (le formulaire marche sans JavaScript : React n'écrit l'adresse de l'action dans la page que
 * pour une action serveur), puis la version enveloppée par `catchSendFailure` une fois la page prise en main
 * (React prend la dernière action donnée au crochet).
 *
 * `toFailedState` doit rester la même d'un rendu à l'autre (fonction du module) : sinon l'enveloppe est refaite à
 * chaque rendu, sans autre effet.
 */
export function useSendFailureSafeAction<State>(
  action: FormStateAction<State>,
  toFailedState: (previous: State, formData: FormData) => State,
): FormStateAction<State> {
  const isHydrated = useIsHydrated();
  const safeAction = useMemo(() => catchSendFailure(action, toFailedState), [action, toFailedState]);
  return isHydrated ? safeAction : action;
}

/** Valeur texte d'un champ envoyé (rien ou un fichier : chaîne vide). */
export function sentText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}
