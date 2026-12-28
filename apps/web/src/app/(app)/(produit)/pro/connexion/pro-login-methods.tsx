"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { MethodSwitch } from "../../../../../auth-code/method-switch";
import { type WhatsAppCodeLabels, WhatsAppCodeForm } from "../../../../../auth-code/whatsapp-code-form";
import type { ProLoginMethod } from "../../../../../auth/pro-return-path";
import { ChatIcon, MailIcon } from "../../../../../components/ui/icons";
import { proLoginDeliveryAction, proWhatsAppLoginAction } from "./actions";
import { type LoginLabels, LoginForm } from "./login-form";

/** Textes du passage d'un moyen à l'autre (jeu commun `authCode.*`), déjà traduits par la page. */
export interface ProLoginSwitchLabels {
  useEmail: string;
  useWhatsApp: string;
  notReceivedUseEmail: string;
  /** Lus seulement : annonce de la bascule au lecteur d'écran. */
  switchedToEmail: string;
  switchedToWhatsApp: string;
}

/** Indicatif fixe devant le numéro du professionnel (décision 34 : un mobile marocain). */
const MOROCCO_PREFIX = "+212";

/**
 * Les deux formulaires de code de P1, interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé (ticket 040-b ; maquette
 * `p1-connexion-whatsapp.md`, critères 2 et 6) : **e-mail par défaut** (le formulaire du ticket 008), ou WhatsApp.
 * Un seul est visible à la fois ; l'autre reste dans la page, caché (`hidden`), pour que sa saisie soit retrouvée si
 * l'on revient. La bascule ne recharge rien : le focus va dans le champ du formulaire montré et une zone `aria-live`
 * l'annonce (« Code sur WhatsApp »). L'adresse de la page suit (`?moyen=whatsapp`), pour qu'un rechargement garde le
 * même formulaire. Même fonctionnement que C6 (`client-login-methods.tsx`), dans l'ordre inverse.
 *
 * Deux chemins vers l'e-mail depuis WhatsApp (CA6, pas de SMS) : le lien sous le bouton du premier temps (il reste sous
 * les encadrés « pas de WhatsApp » et « envoi suspendu ») et « Le code n'arrive pas ? Recevez-le par e-mail » au
 * second temps.
 *
 * Ticket 013 : `lead` (le bouton « Continuer avec Google » et le séparateur « ou ») est montré au premier temps des
 * deux formulaires, entre le titre et le champ ; il disparaît au second temps (le code).
 *
 * BUG-029 : `leadNotice` (l'encadré d'un retour de Google en erreur) n'est rendu qu'une fois, avec le formulaire
 * affiché à l'arrivée (`initialMethod`), au-dessus du bouton Google ; jamais recopié dans le formulaire caché, pour
 * qu'un lecteur d'écran ne l'annonce pas une seconde fois après une bascule. Même règle que C6 (`headingNotice`).
 *
 * Ticket 059-o : `notice` (la mention de l'essai gratuit) est sous la phrase d'accueil des deux formulaires.
 */
export function ProLoginMethods({
  initialMethod,
  heading,
  notice = null,
  emailLabels,
  whatsAppLabels,
  switchLabels,
  methodPaths,
  returnPath,
  lead = null,
  leadNotice = null,
}: {
  initialMethod: ProLoginMethod;
  /** Titre et phrase de P1 pour le formulaire WhatsApp (le formulaire e-mail a les siens, mêmes textes). */
  heading: ReactNode;
  notice?: ReactNode;
  emailLabels: LoginLabels;
  whatsAppLabels: WhatsAppCodeLabels;
  switchLabels: ProLoginSwitchLabels;
  /** Adresse de P1 pour chaque moyen (avec le retour accepté). */
  methodPaths: Record<ProLoginMethod, string>;
  returnPath: string | null;
  lead?: ReactNode;
  /** Encadré d'erreur de Google, montré une seule fois (formulaire d'arrivée), au-dessus de `lead`. */
  leadNotice?: ReactNode;
}) {
  const [method, setMethod] = useState(initialMethod);
  const [switchCount, setSwitchCount] = useState(0);
  const emailRef = useRef<HTMLDivElement>(null);
  const whatsAppRef = useRef<HTMLDivElement>(null);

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

  const switchTo = (next: ProLoginMethod) => {
    setMethod(next);
    setSwitchCount((count) => count + 1);
    window.history.replaceState(window.history.state, "", methodPaths[next]);
  };

  const toEmail = (label: string, icon: ReactNode = null) => (
    <MethodSwitch href={methodPaths.email} onSwitch={() => switchTo("email")} icon={icon}>
      {label}
    </MethodSwitch>
  );

  const leadOf = (formMethod: ProLoginMethod) =>
    leadNotice && formMethod === initialMethod ? (
      <>
        {leadNotice}
        {lead}
      </>
    ) : (
      lead
    );

  return (
    <>
      <div ref={emailRef} hidden={method !== "email"}>
        <LoginForm
          labels={emailLabels}
          emailStepNotice={notice}
          returnPath={returnPath}
          isHidden={method !== "email"}
          emailStepLead={leadOf("email")}
          sendVariant={lead ? "secondary" : "primary"}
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
      <div ref={whatsAppRef} hidden={method !== "whatsapp"}>
        <WhatsAppCodeForm
          action={proWhatsAppLoginAction}
          // Ticket 027-f : numéro sans WhatsApp signalé après l'envoi.
          checkDelivery={proLoginDeliveryAction}
          labels={whatsAppLabels}
          idPrefix="pro-login"
          initialPhone=""
          // Ticket 024 : adresse où revenir une fois connecté (même champ que le formulaire e-mail), relue par le serveur.
          hiddenFields={returnPath ? { retour: returnPath } : {}}
          phoneStepHeading={
            <>
              {heading}
              {notice}
            </>
          }
          phoneStepLead={leadOf("whatsapp")}
          isHidden={method !== "whatsapp"}
          phonePrefix={MOROCCO_PREFIX}
          phoneStepFooter={toEmail(switchLabels.useEmail, <MailIcon className="size-[1.2em] flex-none" />)}
          codeStepFooter={toEmail(switchLabels.notReceivedUseEmail)}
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
