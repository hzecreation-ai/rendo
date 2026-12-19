"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { type EmailCodeLabels, EmailCodeForm } from "../../../../auth-code/email-code-form";
import { type WhatsAppCodeLabels, WhatsAppCodeForm } from "../../../../auth-code/whatsapp-code-form";
import type { ClientLoginMethod } from "../../../../auth/client-return-path";
import type { LoginError } from "../../../../auth/login-flow";
import { useIsHydrated } from "../../../../components/browser-state";
import { ChatIcon, MailIcon } from "../../../../components/ui/icons";
import { clientEmailLoginAction, clientLoginAction, clientLoginDeliveryAction } from "./actions";

/** Textes du passage d'un moyen à l'autre (espace `authCode.*`), déjà traduits par la page. */
export interface ClientLoginSwitchLabels {
  useEmail: string;
  useWhatsApp: string;
  notReceivedUseEmail: string;
  /** Lus seulement : annonce de la bascule au lecteur d'écran. */
  switchedToEmail: string;
  switchedToWhatsApp: string;
}

const SWITCH_CLASSES =
  "inline-flex min-h-12 items-center gap-2 self-start px-1 text-start font-semibold text-primary-text underline " +
  "underline-offset-[3px] cursor-pointer [overflow-wrap:anywhere]";

/**
 * Passage à l'autre moyen : un simple lien vers `/connexion?moyen=…` dans la page rendue par le serveur (sans
 * JavaScript, la page revient avec l'autre formulaire), puis un bouton une fois la page prise en main (maquette C6,
 * partie 6 : la bascule est un `button`, sans rechargement).
 */
function MethodSwitch({
  href,
  onSwitch,
  icon = null,
  children,
}: {
  href: string;
  onSwitch: () => void;
  icon?: ReactNode;
  children: ReactNode;
}) {
  const isHydrated = useIsHydrated();
  if (!isHydrated) {
    return (
      <a href={href} className={SWITCH_CLASSES}>
        {icon}
        {children}
      </a>
    );
  }
  return (
    <button type="button" onClick={onSwitch} className={SWITCH_CLASSES}>
      {icon}
      {children}
    </button>
  );
}

/**
 * Les deux formulaires de C6 (tickets 027-a et 027-d ; maquette `c6-compte-client.md`, critères 2, 3 et 9) : WhatsApp
 * d'abord, ou l'e-mail. **Un seul est visible** à la fois ; l'autre reste dans la page, caché (`hidden`), pour que sa
 * saisie soit retrouvée si l'on revient. La bascule ne recharge rien : le focus va dans le champ du formulaire montré
 * et une zone `aria-live` l'annonce (« Code par e-mail »). L'adresse de la page suit (`?moyen=email`), pour qu'un
 * rechargement garde le même formulaire.
 *
 * Trois chemins vers l'e-mail (report de la décision de l'architecte, fiche 027-d) : le lien sous le bouton du
 * premier temps, qui reste sous les encadrés « pas de WhatsApp » et « envoi suspendu » ; et « Le code n'arrive pas ?
 * Recevez-le par e-mail » au second temps.
 */
export function ClientLoginMethods({
  initialMethod,
  heading,
  whatsAppLabels,
  emailLabels,
  switchLabels,
  initialPhone,
  methodPaths,
  hiddenFields,
}: {
  initialMethod: ClientLoginMethod;
  /** Titre et phrase de C6, les mêmes pour les deux moyens. */
  heading: ReactNode;
  whatsAppLabels: WhatsAppCodeLabels;
  emailLabels: EmailCodeLabels<LoginError>;
  switchLabels: ClientLoginSwitchLabels;
  initialPhone: string;
  /** Adresse de C6 pour chaque moyen (avec le retour accepté). */
  methodPaths: Record<ClientLoginMethod, string>;
  hiddenFields: Record<string, string>;
}) {
  const [method, setMethod] = useState(initialMethod);
  const [switchCount, setSwitchCount] = useState(0);
  const whatsAppRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLDivElement>(null);

  // Après une bascule (pas à l'arrivée) : focus dans le champ du formulaire montré, sinon sur son titre (code bloqué).
  useEffect(() => {
    if (switchCount === 0) return;
    const container = (method === "email" ? emailRef : whatsAppRef).current;
    const target =
      container?.querySelector<HTMLElement>("input:not([type=hidden])") ??
      container?.querySelector<HTMLElement>("h1[tabindex]") ??
      container?.querySelector<HTMLElement>("button");
    target?.focus();
  }, [switchCount, method]);

  const switchTo = (next: ClientLoginMethod) => {
    setMethod(next);
    setSwitchCount((count) => count + 1);
    window.history.replaceState(window.history.state, "", methodPaths[next]);
  };

  const toEmail = (label: string, icon: ReactNode = null) => (
    <MethodSwitch href={methodPaths.email} onSwitch={() => switchTo("email")} icon={icon}>
      {label}
    </MethodSwitch>
  );

  return (
    <>
      <div ref={whatsAppRef} hidden={method !== "whatsapp"}>
        <WhatsAppCodeForm
          action={clientLoginAction}
          checkDelivery={clientLoginDeliveryAction}
          labels={whatsAppLabels}
          idPrefix="c6"
          initialPhone={initialPhone}
          hiddenFields={hiddenFields}
          phoneStepHeading={heading}
          isHidden={method !== "whatsapp"}
          phoneStepFooter={toEmail(switchLabels.useEmail, <MailIcon className="size-[1.2em] flex-none" />)}
          codeStepFooter={toEmail(switchLabels.notReceivedUseEmail)}
        />
      </div>
      <div ref={emailRef} hidden={method !== "email"}>
        <EmailCodeForm
          action={clientEmailLoginAction}
          labels={emailLabels}
          idPrefix="c6"
          hiddenFields={hiddenFields}
          emailStepHeading={heading}
          isHidden={method !== "email"}
          emailStepFooter={
            <MethodSwitch
              href={methodPaths.whatsapp}
              onSwitch={() => switchTo("whatsapp")}
              icon={<ChatIcon className="size-[1.2em] flex-none" />}
            >
              {switchLabels.useWhatsApp}
            </MethodSwitch>
          }
        />
      </div>
      <p aria-live="polite" className="sr-only">
        {switchCount === 0
          ? ""
          : method === "email"
            ? switchLabels.switchedToEmail
            : switchLabels.switchedToWhatsApp}
      </p>
    </>
  );
}
