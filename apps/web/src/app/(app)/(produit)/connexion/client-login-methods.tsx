"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { type EmailCodeLabels, EmailCodeForm } from "../../../../auth-code/email-code-form";
import { MethodSwitch } from "../../../../auth-code/method-switch";
import { type WhatsAppCodeLabels, WhatsAppCodeForm } from "../../../../auth-code/whatsapp-code-form";
import type { ClientLoginMethod } from "../../../../auth/client-return-path";
import type { LoginError } from "../../../../auth/login-flow";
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
  headingNotice = null,
  googleTrail = null,
}: {
  initialMethod: ClientLoginMethod;
  /** Titre et phrase de C6, les mêmes pour les deux moyens. */
  heading: ReactNode;
  /**
   * Ticket 027-g : encadré d'un retour de Google en erreur, sous la phrase d'intro. Rendu **une seule fois** dans la
   * page, avec le formulaire affiché à l'arrivée : il n'est pas recopié dans l'autre formulaire caché, pour qu'un
   * lecteur d'écran ne l'annonce pas une seconde fois à la bascule.
   */
  headingNotice?: ReactNode;
  whatsAppLabels: WhatsAppCodeLabels;
  emailLabels: EmailCodeLabels<LoginError>;
  switchLabels: ClientLoginSwitchLabels;
  initialPhone: string;
  /** Adresse de C6 pour chaque moyen (avec le retour accepté). */
  methodPaths: Record<ClientLoginMethod, string>;
  hiddenFields: Record<string, string>;
  /**
   * Ticket 027-g : bloc « Continuer avec Google » de chaque formulaire, sous son lien de bascule, au premier temps
   * seulement (même place pour les deux ; l'aide n'est que sous celui de WhatsApp). Absent sans les clés Google.
   */
  googleTrail?: Record<ClientLoginMethod, ReactNode> | null;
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

  const headingOf = (formMethod: ClientLoginMethod) =>
    headingNotice && formMethod === initialMethod ? (
      <>
        {heading}
        {headingNotice}
      </>
    ) : (
      heading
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
          phoneStepHeading={headingOf("whatsapp")}
          isHidden={method !== "whatsapp"}
          phoneStepFooter={toEmail(switchLabels.useEmail, <MailIcon className="size-[1.2em] flex-none" />)}
          codeStepFooter={toEmail(switchLabels.notReceivedUseEmail)}
          phoneStepTrail={googleTrail?.whatsapp ?? null}
        />
      </div>
      <div ref={emailRef} hidden={method !== "email"}>
        <EmailCodeForm
          action={clientEmailLoginAction}
          labels={emailLabels}
          idPrefix="c6"
          hiddenFields={hiddenFields}
          emailStepHeading={headingOf("email")}
          isHidden={method !== "email"}
          emailStepTrail={googleTrail?.email ?? null}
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
