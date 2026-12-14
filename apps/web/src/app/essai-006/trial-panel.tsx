"use client";

// ESSAI JETABLE du ticket 006 : page sans design ni traduction (textes en dur, assumé pour un essai).
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const SW_URL = "/essai-006/sw.js";
const SW_SCOPE = "/essai-006/";
/** Identifiant de l'appli d'essai : quand elle ouvre la page, le navigateur l'indique comme « provenance ». */
const TRIAL_APP_REFERRER = "android-app://ma.rendo.essai";
const OPENED_IN_APP_KEY = "essai-006-dans-l-appli";

type Delay = 0 | 30 | 120;

const buttonClass =
  "min-h-12 rounded-md border border-current px-4 py-2 font-medium disabled:cursor-not-allowed disabled:opacity-50";

/** « Appli d'essai » si la page a été ouverte par l'appli Android (gardé pendant la visite). */
function readOpenedIn(): string {
  if (document.referrer.startsWith(TRIAL_APP_REFERRER)) sessionStorage.setItem(OPENED_IN_APP_KEY, "1");
  if (sessionStorage.getItem(OPENED_IN_APP_KEY) === "1") return "l'appli d'essai Android";
  if (window.matchMedia("(display-mode: standalone)").matches) return "un site ajouté à l'écran d'accueil";
  return "le navigateur";
}

const noSubscription = () => () => {};

function base64UrlToBytes(text: string): Uint8Array<ArrayBuffer> {
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
}

/** Attend que le service worker soit actif (l'abonnement est refusé avant). */
function waitForActive(registration: ServiceWorkerRegistration): Promise<void> {
  if (registration.active) return Promise.resolve();
  const worker = registration.installing ?? registration.waiting;
  if (!worker) return Promise.reject(new Error("service worker absent"));
  return new Promise((resolve, reject) => {
    worker.addEventListener("statechange", () => {
      if (worker.state === "activated") resolve();
      if (worker.state === "redundant") reject(new Error("service worker refusé"));
    });
  });
}

function describeMediaError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  switch (name) {
    case "NotAllowedError":
      return "Autorisation refusée. Pour la redonner : appui long sur l'icône de l'appli > Infos sur l'appli > Autorisations (ou réglages du site dans Chrome), autorisez la caméra et le micro, puis réessayez.";
    case "NotFoundError":
      return "Aucune caméra ou aucun micro trouvé sur cet appareil.";
    case "NotReadableError":
      return "La caméra ou le micro est déjà utilisé par une autre appli. Fermez-la et réessayez.";
    default:
      return `Échec : ${name || String(error)}`;
  }
}

export function TrialPanel({ vapidPublicKey }: { vapidPublicKey: string | null }) {
  const openedIn = useSyncExternalStore(noSubscription, readOpenedIn, () => "…");

  // --- Notifications ---
  const [permission, setPermission] = useState<string>("…");
  const [endpoint, setEndpoint] = useState<string | null>(null);
  const [pushMessage, setPushMessage] = useState<string>("");
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
        setPermission("non prises en charge ici");
        return;
      }
      setPermission(Notification.permission);
      const registration = await navigator.serviceWorker.getRegistration(SW_SCOPE);
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) setEndpoint(subscription.endpoint);
    })();
  }, []);

  async function subscribe() {
    if (!vapidPublicKey) return;
    setIsBusy(true);
    setPushMessage("");
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") {
        setPushMessage(
          "Notifications refusées : l'abonnement est impossible. Redonnez l'autorisation, puis réessayez.",
        );
        return;
      }
      const registration = await navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE });
      await waitForActive(registration);
      // Un ancien abonnement a pu être fait avec d'autres clés : on repart de zéro.
      await (await registration.pushManager.getSubscription())?.unsubscribe();
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64UrlToBytes(vapidPublicKey),
      });
      setEndpoint(subscription.endpoint);
      setPushMessage("Abonnement réussi. Choisissez maintenant quand recevoir la notification.");
    } catch (error) {
      setPushMessage(`Échec de l'abonnement : ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setIsBusy(false);
    }
  }

  async function sendPush(delaySec: Delay) {
    if (!endpoint) return;
    setIsBusy(true);
    setPushMessage("");
    try {
      const response = await fetch("/api/essai-006/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint, delaySec }),
      });
      const { result } = (await response.json()) as { result: string };
      if (result === "sent") setPushMessage("Envoyée : elle doit apparaître dans quelques secondes.");
      else if (result === "scheduled")
        setPushMessage(
          `Programmée dans ${delaySec} secondes. Mettez l'appli en arrière-plan ou fermez-la maintenant, puis attendez.`,
        );
      else setPushMessage(`Échec de l'envoi (${result}).`);
    } catch (error) {
      setPushMessage(`Échec de l'envoi : ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setIsBusy(false);
    }
  }

  // --- Caméra et micro ---
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const frameRef = useRef<number>(0);
  const [mediaMessage, setMediaMessage] = useState<string>("");
  const [devices, setDevices] = useState<string>("");
  const [micLevel, setMicLevel] = useState(0);
  const [isMediaOn, setIsMediaOn] = useState(false);

  function stopMedia() {
    cancelAnimationFrame(frameRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    void audioContextRef.current?.close();
    audioContextRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsMediaOn(false);
    setMicLevel(0);
  }

  useEffect(() => stopMedia, []);

  async function startMedia() {
    setMediaMessage("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: true,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const [video] = stream.getVideoTracks();
      const [audio] = stream.getAudioTracks();
      const facing = video?.getSettings().facingMode;
      setDevices(
        `Caméra : ${video?.label || "inconnue"}${facing ? ` (${facing === "user" ? "avant" : facing})` : ""}. Micro : ${audio?.label || "inconnu"}.`,
      );
      // Niveau du micro : la barre bouge quand vous parlez.
      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 512;
      audioContext.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      const tick = () => {
        analyser.getByteTimeDomainData(samples);
        let sum = 0;
        for (const sample of samples) sum += ((sample - 128) / 128) ** 2;
        setMicLevel(Math.min(100, Math.round(Math.sqrt(sum / samples.length) * 300)));
        frameRef.current = requestAnimationFrame(tick);
      };
      tick();
      setIsMediaOn(true);
    } catch (error) {
      stopMedia();
      setMediaMessage(describeMediaError(error));
    }
  }

  return (
    <div className="mt-4 flex flex-col gap-8">
      <p>
        Page ouverte dans : <strong>{openedIn}</strong>
      </p>

      <section aria-labelledby="essai-notifications" className="flex flex-col gap-3">
        <h2 id="essai-notifications" className="text-xl font-semibold">
          1. Notifications
        </h2>
        <p>
          Autorisation des notifications : <strong>{permission}</strong>
          {endpoint ? " ; abonnement actif" : ""}
        </p>
        {vapidPublicKey ? (
          <button type="button" className={buttonClass} onClick={subscribe} disabled={isBusy}>
            S&apos;abonner aux notifications
          </button>
        ) : (
          <p>Notifications non configurées sur ce serveur (clés VAPID absentes).</p>
        )}
        {endpoint && (
          <div className="flex flex-wrap gap-3">
            <button type="button" className={buttonClass} onClick={() => sendPush(0)} disabled={isBusy}>
              Recevoir maintenant
            </button>
            <button type="button" className={buttonClass} onClick={() => sendPush(30)} disabled={isBusy}>
              Dans 30 secondes
            </button>
            <button type="button" className={buttonClass} onClick={() => sendPush(120)} disabled={isBusy}>
              Dans 2 minutes
            </button>
          </div>
        )}
        <p role="status">{pushMessage}</p>
      </section>

      <section aria-labelledby="essai-camera" className="flex flex-col gap-3">
        <h2 id="essai-camera" className="text-xl font-semibold">
          2. Caméra et micro
        </h2>
        {isMediaOn ? (
          <button type="button" className={buttonClass} onClick={stopMedia}>
            Arrêter la caméra et le micro
          </button>
        ) : (
          <button type="button" className={buttonClass} onClick={startMedia}>
            Afficher la caméra et le micro
          </button>
        )}
        <video
          ref={videoRef}
          aria-label="Image de votre caméra"
          className="aspect-[3/4] w-full max-w-xs bg-black object-cover"
          playsInline
          muted
          hidden={!isMediaOn}
        />
        {isMediaOn && (
          <>
            <p>{devices}</p>
            <label className="flex flex-col gap-1">
              Niveau du micro (parlez : la barre doit bouger)
              <meter min={0} max={100} value={micLevel} className="h-6 w-full max-w-xs" />
            </label>
          </>
        )}
        <p role="status">{mediaMessage}</p>
      </section>
    </div>
  );
}
