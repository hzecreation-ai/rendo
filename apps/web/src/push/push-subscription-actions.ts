"use server";

import { deletePushSubscription, getDb, hasPushSubscription, savePushSubscription } from "@rdv/db";
import { readPushSubscriptionInput } from "./push-subscription-input";
import { readReadyProForApi } from "../server/pro-guard";
import { getPushSetup } from "../server/push/push-setup";

/**
 * Actions de l'écran « Notifications » (ticket 024, CA3 ; avis de l'architecte, partie 3.2). Des actions serveur
 * plutôt qu'une route : Next.js vérifie qu'elles viennent bien du site (origine), et elles exigent un professionnel
 * connecté qui a fini sa mise en route. L'abonnement n'est accepté que vers un service de notification connu.
 *
 * Aucune ne lève d'erreur vers l'écran : le résultat dit ce qui s'est passé. Aucun journal ne contient l'adresse de
 * l'appareil.
 */

export type PushSubscriptionSaveResult = "saved" | "refused" | "failed";

/** Enregistre l'appareil pour le professionnel connecté (« Activer les notifications »). */
export async function savePushSubscriptionAction(input: unknown): Promise<PushSubscriptionSaveResult> {
  if (!getPushSetup().sender) return "refused";
  const subscription = readPushSubscriptionInput(input);
  if (!subscription) return "refused";
  try {
    const access = await readReadyProForApi();
    if (!access.isAllowed) return "refused";
    await savePushSubscription(getDb(), access.professional.userId, subscription);
    return "saved";
  } catch (error) {
    console.error("Notifications : appareil non enregistré", { name: (error as Error | null)?.name });
    return "failed";
  }
}

/** Retire cet appareil du compte (« Désactiver sur cet appareil »). Vrai si c'est fait (ou déjà fait). */
export async function deletePushSubscriptionAction(endpoint: unknown): Promise<boolean> {
  if (typeof endpoint !== "string" || endpoint.length > 2048) return false;
  try {
    const access = await readReadyProForApi();
    if (!access.isAllowed) return false;
    await deletePushSubscription(getDb(), access.professional.userId, endpoint);
    return true;
  } catch (error) {
    console.error("Notifications : appareil non retiré", { name: (error as Error | null)?.name });
    return false;
  }
}

/**
 * Le serveur connaît-il cet appareil pour ce compte ? Faux s'il a été retiré (réponse 404 ou 410 du service,
 * déconnexion, autre compte) : l'écran affiche alors « Désactivées ». `null` si on ne peut pas savoir (réseau).
 */
export async function isPushSubscriptionKnownAction(endpoint: unknown): Promise<boolean | null> {
  if (typeof endpoint !== "string" || endpoint.length > 2048) return false;
  try {
    const access = await readReadyProForApi();
    if (!access.isAllowed) return false;
    return await hasPushSubscription(getDb(), access.professional.userId, endpoint);
  } catch {
    return null;
  }
}
