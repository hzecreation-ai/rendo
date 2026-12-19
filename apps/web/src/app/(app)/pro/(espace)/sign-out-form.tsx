"use client";

import { type FormEvent, type ReactNode, startTransition, useRef } from "react";
import { readCurrentSubscription } from "../../../../push/push-browser";
import { PUSH_ENDPOINT_FIELD } from "../../../../push/sign-out-fields";
import { signOutAction } from "./actions";

/** Attente au plus de l'abonnement de l'appareil avant de se déconnecter quand même. */
const SUBSCRIPTION_READ_TIMEOUT_MS = 3000;

/**
 * Formulaire « Se déconnecter » (ticket 008 ; ticket 024, avis de l'architecte, partie 3.4) : avant de déconnecter,
 * les notifications de **cet** appareil sont coupées (sinon un ordinateur partagé continuerait à recevoir les noms
 * des clients) : l'abonnement du navigateur est retiré, et son adresse part avec le formulaire pour que le serveur
 * le retire aussi. Sans JavaScript, ou si l'appareil n'a pas de notifications, la déconnexion se fait comme avant
 * (l'abonnement oublié sera retiré à la première réponse 404 ou 410 du service).
 */
export function SignOutForm({ children, className }: { children: ReactNode; className?: string }) {
  const isSubmittingRef = useRef(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    const formData = new FormData(event.currentTarget);
    void (async () => {
      try {
        const subscription = await Promise.race([
          readCurrentSubscription(),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), SUBSCRIPTION_READ_TIMEOUT_MS)),
        ]);
        if (subscription) {
          formData.set(PUSH_ENDPOINT_FIELD, subscription.endpoint);
          await subscription.unsubscribe().catch(() => false);
        }
      } catch {
        // Rien à couper : on se déconnecte quand même.
      }
      startTransition(async () => {
        try {
          await signOutAction(formData);
        } finally {
          isSubmittingRef.current = false;
        }
      });
    })();
  }

  return (
    <form action={signOutAction} onSubmit={handleSubmit} className={className}>
      <input type="hidden" name={PUSH_ENDPOINT_FIELD} defaultValue="" />
      {children}
    </form>
  );
}
