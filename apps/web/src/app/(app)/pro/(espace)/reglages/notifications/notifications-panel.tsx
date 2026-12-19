"use client";

import { Fragment, type ReactNode, useEffect, useRef, useState } from "react";
import { useIsBarSticky, useIsOnline } from "../../../../../../components/browser-state";
import { Button } from "../../../../../../components/ui/button";
import { BackIcon, BellOffIcon, CheckIcon } from "../../../../../../components/ui/icons";
import { Message } from "../../../../../../components/ui/message";
import { LogoSymbol } from "../../../../../../landing/logo-symbol";
import { ProgressLink } from "../../../../../../navigation/progress-link";
import { showTestNotification, subscribeThisDevice } from "../../../../../../push/push-browser";
import {
  type DeniedSteps,
  type PushDeviceState,
  deniedStepsOf,
  isDesktopDevice,
} from "../../../../../../push/push-device-state";
import {
  deletePushSubscriptionAction,
  savePushSubscriptionAction,
} from "../../../../../../push/push-subscription-actions";
import { usePushDevice } from "../../../../../../push/use-push-device-state";

/** Textes de l'écran, déjà traduits par la page (aucun fichier de traduction envoyé au navigateur). */
export interface NotificationsLabels {
  title: string;
  /** Lien « Réglages » au-dessus du titre, sur ordinateur. */
  back: string;
  intro: string;
  example: string;
  exampleAlt: string;
  exampleNote: string;
  /** Nom de l'appli affiché par le téléphone (`manifest.name`). */
  appName: string;
  /** Titre et ligne de la notification dessinée en exemple. */
  exampleTitle: string;
  exampleBody: string;
  perDevice: string;
  perDeviceDesktop: string;
  enable: string;
  waiting: string;
  waitingHelp: string;
  enabled: string;
  enabledText: string;
  testSent: string;
  testMissing: string;
  disable: string;
  disabledDone: string;
  denied: string;
  deniedHowTitle: string;
  deniedSteps: Record<DeniedSteps, [string, string, string]>;
  deniedAfter: string;
  iphoneTitle: string;
  iphoneSteps: [string, string, string];
  iphoneUpdate: string;
  unsupported: string;
  unsupportedHow: string;
  error: string;
  offline: string;
  /** Notification d'essai (`push.test.*`) et langue de l'interface. */
  testTitle: string;
  testBody: string;
  lang: string;
}

/** Ce qui vient de se passer sur cet écran (message en haut). */
type Notice = "enabled" | "disabled" | "error" | "offline" | null;

const DENIED_STEPS_ID = "notifications-denied-steps";
const IPHONE_STEPS_ID = "notifications-iphone-steps";
const EXAMPLE_ID = "notifications-example";

const TITLE_CLASSES =
  "font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere] " +
  "focus:outline-none focus-visible:outline-2 @min-[56em]/frame:text-title-lg";
const CARD_CLASSES = "flex flex-col gap-3 rounded-card border border-border bg-surface p-4 shadow-card";
const SMALL_MUTED = "text-small text-text-muted";

/** Mots en lettres latines d'une phrase arabe (« Rendo », « iPhone », « Safari ») isolés dans `<bdi>`. */
const LATIN_RUN = /([A-Za-z][A-Za-z0-9.]*(?: [A-Za-z0-9][A-Za-z0-9.]*)*)/;

function Isolated({ text, isArabic }: { text: string; isArabic: boolean }): ReactNode {
  if (!isArabic) return text;
  const parts = text.split(LATIN_RUN);
  if (parts.length === 1) return text;
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <bdi key={index} dir="ltr">
        {part}
      </bdi>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}

/**
 * Écran « Notifications » (ticket 024 ; maquette `notifications.md`, validée le 2026-12-19, décision 52).
 *
 * - **Une seule action** : « Activer les notifications » (pas encore activées, échec) ou « Désactiver sur cet
 *   appareil » (activées, bouton à contour, sans confirmation) ; aucune quand c'est bloqué ou impossible.
 * - La question du navigateur n'est posée **qu'après l'appui** (CA2) ; pendant ce temps, « En attente de votre
 *   réponse… ». Oui : l'appareil est enregistré, message vert, notification d'essai. Non : « bloquées », avec les
 *   étapes de l'appareil (appli Android, Chrome sur Android, ordinateur, iPhone).
 * - L'état se relit seul quand l'autorisation change ou quand on revient sur l'écran (sans recharger).
 * - Échec de l'enregistrement : encadré framboise (`error`) ou gris (`common.offline`), l'abonnement du navigateur
 *   est retiré (rien à moitié), le bouton revient.
 *
 * Mise en page : téléphone, le bouton dans la barre du bas ; ordinateur, à la fin du contenu.
 */
export function NotificationsPanel({
  labels,
  publicKey,
  backHref,
}: {
  labels: NotificationsLabels;
  publicKey: string;
  backHref: string;
}) {
  const [isBusy, setIsBusy] = useState(false);
  const [isWaitingAnswer, setIsWaitingAnswer] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [noticeCount, setNoticeCount] = useState(0);
  const { reading, refresh } = usePushDevice(isBusy);
  const isOnline = useIsOnline();
  const isBarSticky = useIsBarSticky();
  const noticeRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const isArabic = labels.lang === "ar";

  // Chaque message reçoit le focus : il est lu ; le bouton peut avoir disparu (bloquées).
  useEffect(() => {
    if (noticeCount > 0) (noticeRef.current ?? titleRef.current)?.focus();
  }, [noticeCount]);

  const show = (next: Notice) => {
    setNotice(next);
    setNoticeCount((count) => count + 1);
  };

  const state: PushDeviceState | null = reading?.state ?? null;
  // Le message vert de l'activation ne vaut que tant que les notifications restent activées.
  const shownNotice = notice === "enabled" && state !== "on" ? null : notice;

  async function enable() {
    if (isBusy) return;
    if (!navigator.onLine) {
      show("offline");
      return;
    }
    setIsBusy(true);
    setIsWaitingAnswer(true);
    setNotice(null);
    let subscription: PushSubscription | null = null;
    try {
      const answer = await subscribeThisDevice(publicKey);
      setIsWaitingAnswer(false);
      subscription = answer.subscription;
      if (!subscription) {
        // « Non » : l'écran passe à « bloquées », le bouton disparaît, le focus revient au titre. Question fermée
        // sans réponse : rien ne change, le focus reste sur le bouton.
        const next = await refresh();
        if (next.state !== "off") show(null);
        return;
      }
      const result = await savePushSubscriptionAction(subscription.toJSON());
      if (result !== "saved") throw new Error(result);
      await refresh();
      await showTestNotification({ title: labels.testTitle, body: labels.testBody, lang: labels.lang });
      show("enabled");
    } catch {
      // Rien à moitié : l'abonnement du navigateur est retiré si le serveur ne l'a pas enregistré.
      await subscription?.unsubscribe().catch(() => false);
      await refresh().catch(() => undefined);
      show(navigator.onLine ? "error" : "offline");
    } finally {
      setIsWaitingAnswer(false);
      setIsBusy(false);
    }
  }

  async function disable() {
    if (isBusy) return;
    setIsBusy(true);
    try {
      const endpoint = reading?.endpoint;
      if (endpoint) await deletePushSubscriptionAction(endpoint).catch(() => false);
      const registration = await navigator.serviceWorker.getRegistration("/");
      await (await registration?.pushManager.getSubscription())?.unsubscribe();
      await refresh();
      show("disabled");
    } catch {
      await refresh().catch(() => undefined);
    } finally {
      setIsBusy(false);
    }
  }

  const facts = reading?.facts;
  const perDevice = facts && isDesktopDevice(facts) ? labels.perDeviceDesktop : labels.perDevice;
  const isJustEnabled = shownNotice === "enabled";

  const example = (
    // Petit écran avec police agrandie (320 px, 200 %) : marges de la carte réduites, pour laisser au texte de
    // l'exemple la place d'un mot entier, même avec les polices plus larges de Linux et d'Android.
    <section aria-labelledby={EXAMPLE_ID} className={`${CARD_CLASSES} @max-[18em]/frame:p-2`}>
      <p id={EXAMPLE_ID} className="text-small font-semibold text-text-muted">
        {labels.example}
      </p>
      <ExampleNotification labels={labels} />
      <p className={SMALL_MUTED}>{labels.exampleNote}</p>
    </section>
  );

  let body: ReactNode;
  let action: ReactNode = null;
  if (isWaitingAnswer) {
    body = (
      <>
        <p>{labels.intro}</p>
        <p className={SMALL_MUTED}>{labels.waitingHelp}</p>
      </>
    );
    action = (
      <Button
        isLoading
        loadingLabel={labels.waiting}
        className="flex w-full @min-[56em]/frame:inline-flex @min-[56em]/frame:w-auto"
      >
        {labels.enable}
      </Button>
    );
  } else if (state === "on") {
    body = isJustEnabled ? (
      <>
        <p>
          <Isolated text={labels.enabledText} isArabic={isArabic} />
        </p>
        <p className={SMALL_MUTED}>{labels.testSent}</p>
        <p className={SMALL_MUTED}>{labels.testMissing}</p>
      </>
    ) : (
      <>
        <section className={CARD_CLASSES}>
          <p className="flex items-center gap-2 font-semibold">
            <CheckIcon className="text-success" />
            {labels.enabled}
          </p>
          <p>
            <Isolated text={labels.enabledText} isArabic={isArabic} />
          </p>
        </section>
        {example}
      </>
    );
    action = (
      <Button
        variant="secondary"
        onClick={disable}
        isLoading={isBusy}
        className="flex w-full @min-[56em]/frame:inline-flex @min-[56em]/frame:w-auto"
      >
        {labels.disable}
      </Button>
    );
  } else if (state === "blocked" && facts) {
    const steps = labels.deniedSteps[deniedStepsOf(facts)];
    body = (
      <>
        <Message variant="offline" Icon={BellOffIcon}>
          <Isolated text={labels.denied} isArabic={isArabic} />
        </Message>
        <section aria-labelledby={DENIED_STEPS_ID} className={CARD_CLASSES}>
          <h2 id={DENIED_STEPS_ID} className="text-subtitle leading-snug font-semibold">
            {labels.deniedHowTitle}
          </h2>
          <Steps steps={steps} isArabic={isArabic} />
          <p className={SMALL_MUTED}>{labels.deniedAfter}</p>
        </section>
      </>
    );
  } else if (state === "iphoneInstall") {
    body = (
      <>
        <p>{labels.intro}</p>
        <section aria-labelledby={IPHONE_STEPS_ID} className={CARD_CLASSES}>
          <h2 id={IPHONE_STEPS_ID} className="text-subtitle leading-snug font-semibold">
            <Isolated text={labels.iphoneTitle} isArabic={isArabic} />
          </h2>
          <Steps steps={labels.iphoneSteps} isArabic={isArabic} />
          <p className={SMALL_MUTED}>
            <Isolated text={labels.iphoneUpdate} isArabic={isArabic} />
          </p>
        </section>
      </>
    );
  } else if (state === "iphoneUpdate") {
    body = (
      <Message variant="offline" Icon={BellOffIcon}>
        <Isolated text={labels.iphoneUpdate} isArabic={isArabic} />
      </Message>
    );
  } else if (state === "unsupported") {
    body = (
      <>
        <Message variant="offline" Icon={BellOffIcon}>
          <Isolated text={labels.unsupported} isArabic={isArabic} />
        </Message>
        <p>
          <Isolated text={labels.unsupportedHow} isArabic={isArabic} />
        </p>
      </>
    );
  } else {
    // Pas encore activées (ou état en cours de lecture : l'écran s'affiche sans le bouton, puis il apparaît).
    body = (
      <>
        <p>{labels.intro}</p>
        {example}
        <p className={SMALL_MUTED}>{perDevice}</p>
      </>
    );
    if (state === "off") {
      action = (
        <Button
          onClick={enable}
          className="flex w-full @min-[56em]/frame:inline-flex @min-[56em]/frame:w-auto"
        >
          {labels.enable}
        </Button>
      );
    }
  }

  let noticeBox: ReactNode = null;
  if (shownNotice === "enabled") {
    noticeBox = (
      <Message variant="success" ref={noticeRef} key={noticeCount}>
        {labels.enabled}
      </Message>
    );
  } else if (shownNotice === "disabled" && state === "off") {
    noticeBox = (
      <Message variant="success" ref={noticeRef} key={noticeCount}>
        {labels.disabledDone}
      </Message>
    );
  } else if (shownNotice === "error" && state === "off") {
    noticeBox = (
      <Message variant="error" ref={noticeRef} key={noticeCount}>
        {labels.error}
      </Message>
    );
  } else if ((shownNotice === "offline" && state === "off") || (!isOnline && action !== null)) {
    noticeBox = (
      <Message variant="offline" ref={noticeRef} key={noticeCount}>
        {labels.offline}
      </Message>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[40rem] flex-1 flex-col gap-6 px-4 pt-4 pb-0 @min-[56em]/frame:mx-0 @min-[56em]/frame:max-w-[46em] @min-[56em]/frame:px-10 @min-[56em]/frame:pt-8 @min-[56em]/frame:pb-10">
      <div className="flex flex-col gap-2">
        <ProgressLink
          href={backHref}
          className="hidden min-h-12 items-center gap-1.5 self-start px-1 font-semibold text-primary-text underline underline-offset-[3px] @min-[56em]/frame:inline-flex"
        >
          <BackIcon className="rtl:-scale-x-100" />
          {labels.back}
        </ProgressLink>
        <h1 ref={titleRef} tabIndex={-1} className={TITLE_CLASSES}>
          {labels.title}
        </h1>
      </div>

      <div
        className="flex flex-col gap-5 hyphens-auto [overflow-wrap:anywhere]"
        aria-busy={reading === null || undefined}
      >
        {noticeBox}
        {body}
      </div>

      {action ? (
        // Téléphone : barre du bas, fixée seulement si l'écran a assez de hauteur ; ordinateur : fin du contenu.
        <div
          className={[
            "-mx-4 mt-auto flex flex-col gap-2 border-t border-border bg-surface px-4 pt-3 pb-4",
            isBarSticky ? "sticky bottom-0" : "",
            "@min-[56em]/frame:static! @min-[56em]/frame:mx-0 @min-[56em]/frame:mt-0 @min-[56em]/frame:items-start @min-[56em]/frame:border-0 @min-[56em]/frame:bg-transparent @min-[56em]/frame:p-0",
          ].join(" ")}
        >
          {action}
        </div>
      ) : (
        <div className="pb-6 @min-[56em]/frame:hidden" />
      )}
    </main>
  );
}

/** Étapes numérotées (`ol`), une clé par étape. */
function Steps({ steps, isArabic }: { steps: readonly string[]; isArabic: boolean }) {
  return (
    <ol className="flex flex-col gap-2.5">
      {steps.map((step, index) => (
        <li key={index} className="grid grid-cols-[1.9em_minmax(0,1fr)] items-start gap-2.5">
          <span
            aria-hidden="true"
            className="grid size-[1.9em] place-items-center rounded-full bg-primary-soft text-[0.9375em] font-semibold text-primary-text"
          >
            {index + 1}
          </span>
          <span>
            <Isolated text={step} isArabic={isArabic} />
          </span>
        </li>
      ))}
    </ol>
  );
}

/**
 * Exemple de notification, dessiné comme le téléphone l'affichera (couleurs du système, pas du thème :
 * `styles/themes/notification-example.css`) : une image
 * pour le lecteur d'écran, avec son texte de remplacement. Identité du produit : symbole prune sur crème.
 */
function ExampleNotification({ labels }: { labels: NotificationsLabels }) {
  return (
    // Conteneur mesuré : à petite largeur (320 px, police à 200 %), la grande icône quitte la colonne du texte
    // (le petit symbole à côté de « Rendo » reste), sinon le texte n'aurait plus que quelques pixels.
    <div className="@container/notification">
      <div
        role="img"
        aria-label={labels.exampleAlt}
        className="notification-example grid grid-cols-[minmax(0,1fr)] items-center @min-[15em]/notification:grid-cols-[minmax(0,1fr)_2.5rem] gap-x-2.5 gap-y-0.5 rounded-[1.125rem] px-3.5 py-3 text-[0.875rem] leading-snug @max-[15em]/notification:px-2"
      >
        <span
          aria-hidden="true"
          className="notification-example-app col-span-full flex items-center gap-1.5 text-[0.75rem]"
        >
          <span className="notification-example-badge grid size-4 place-items-center rounded-full">
            <LogoSymbol className="size-[0.7rem]" />
          </span>
          <bdi>{labels.appName}</bdi>
        </span>
        <span aria-hidden="true" className="col-start-1 font-semibold">
          {labels.exampleTitle}
        </span>
        <span aria-hidden="true" className="col-start-1 row-start-3 [overflow-wrap:anywhere]">
          {labels.exampleBody}
        </span>
        <span
          aria-hidden="true"
          className="notification-example-icon col-start-2 row-span-2 row-start-2 hidden size-10 @min-[15em]/notification:grid place-items-center rounded-full"
        >
          <LogoSymbol className="size-7" />
        </span>
      </div>
    </div>
  );
}
