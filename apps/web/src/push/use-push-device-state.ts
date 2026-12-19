"use client";

import { useCallback, useEffect, useState } from "react";
import { isPushSubscriptionKnownAction } from "./push-subscription-actions";
import { readCurrentSubscription, readDeviceBasics, watchPermission } from "./push-browser";
import { type PushDeviceFacts, type PushDeviceState, pushDeviceStateOf } from "./push-device-state";

export interface PushDeviceReading {
  state: PushDeviceState;
  facts: PushDeviceFacts;
  /** Adresse de l'abonnement de ce navigateur, s'il y en a un. */
  endpoint: string | null;
}

/**
 * Lit l'état des notifications de cet appareil (ticket 024) : autorisation, abonnement du navigateur, et le serveur
 * le connaît-il encore pour ce compte (sinon « Désactivées » : appareil retiré après une réponse 404 ou 410, ou
 * abonné par un autre compte). Réseau coupé : on se fie au navigateur.
 */
export async function readPushDevice(): Promise<PushDeviceReading> {
  const basics = readDeviceBasics();
  let subscription: PushSubscription | null = null;
  try {
    subscription = await readCurrentSubscription();
  } catch {
    subscription = null;
  }
  let isSubscribed = false;
  if (subscription && basics.permission === "granted") {
    try {
      isSubscribed = (await isPushSubscriptionKnownAction(subscription.endpoint)) !== false;
    } catch {
      isSubscribed = true;
    }
  }
  const facts = { ...basics, isSubscribed };
  return { state: pushDeviceStateOf(facts), facts, endpoint: subscription?.endpoint ?? null };
}

/**
 * État de l'appareil, `null` tant qu'il n'est pas lu (rendu du serveur, premier affichage). Relu quand
 * l'autorisation change ou quand on revient sur l'écran (`watchPermission`), sauf pendant `isPaused`.
 */
export function usePushDevice(isPaused = false): {
  reading: PushDeviceReading | null;
  refresh: () => Promise<PushDeviceReading>;
} {
  const [reading, setReading] = useState<PushDeviceReading | null>(null);
  const refresh = useCallback(async () => {
    const next = await readPushDevice();
    setReading(next);
    return next;
  }, []);

  useEffect(() => {
    if (isPaused) return;
    let isCurrent = true;
    const update = () => {
      void readPushDevice().then((next) => {
        if (isCurrent) setReading(next);
      });
    };
    update();
    const stop = watchPermission(update);
    return () => {
      isCurrent = false;
      stop();
    };
  }, [isPaused]);

  return { reading, refresh };
}
