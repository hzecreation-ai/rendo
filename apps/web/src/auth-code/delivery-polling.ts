import {
  AUTH_CODE_DELIVERY_POLL_INTERVAL_MS,
  type AuthCodeDelivery,
  canPollAuthCodeDeliveryAgain,
  isAuthCodeDeliveryFinal,
} from "@rdv/domain";

/**
 * Demande de l'état d'un envoi de code par l'écran du code (ticket 027-f, CA3), sans React ni navigateur pour être
 * testée seule (`delivery-polling.test.ts`) : une demande toutes les 3 s, pendant 30 s au plus après le départ, arrêt
 * dès une réponse définitive (remis, lu, échec, inconnu). Hors ligne ou erreur de la demande : arrêt sans rien
 * signaler (le lien vers l'e-mail et « Recevoir un nouveau code » restent les sorties).
 *
 * Un onglet mis de côté (le client passe à WhatsApp) retarde les minuteries : à son retour, la demande en attente
 * part encore une fois, puis l'interrogation s'arrête si les 30 s sont passées.
 */
export interface DeliveryPollingOptions {
  check(): Promise<AuthCodeDelivery>;
  /** Réponse définitive (appelée une fois au plus), sauf `PENDING`. */
  onFinal(delivery: AuthCodeDelivery): void;
  isOnline(): boolean;
  now(): number;
  schedule(run: () => void, delayMs: number): unknown;
  cancel(handle: unknown): void;
}

/** Lance l'interrogation ; rend la fonction qui l'arrête (à appeler quand l'écran change d'envoi ou disparaît). */
export function startDeliveryPolling(options: DeliveryPollingOptions): () => void {
  const startedAt = options.now();
  let isStopped = false;
  let handle: unknown;

  function scheduleNext() {
    if (isStopped || !canPollAuthCodeDeliveryAgain(options.now() - startedAt)) return;
    handle = options.schedule(() => void poll(), AUTH_CODE_DELIVERY_POLL_INTERVAL_MS);
  }

  async function poll() {
    if (isStopped || !options.isOnline()) return;
    let delivery: AuthCodeDelivery;
    try {
      delivery = await options.check();
    } catch {
      return;
    }
    if (isStopped) return;
    if (isAuthCodeDeliveryFinal(delivery)) {
      isStopped = true;
      options.onFinal(delivery);
      return;
    }
    scheduleNext();
  }

  scheduleNext();
  return () => {
    isStopped = true;
    options.cancel(handle);
  };
}
