"use client";

import { useEffect, useRef, useState } from "react";
import {
  type WhatsAppCodeAction,
  type WhatsAppCodeDeliveryAction,
  type WhatsAppCodeLabels,
  WhatsAppCodeForm,
} from "../../../../../../auth-code/whatsapp-code-form";
import { useIsHydrated } from "../../../../../../components/browser-state";
import { buttonClassName } from "../../../../../../components/ui/button";

export interface WhatsAppLoginLabels {
  intro: string;
  current: string;
  change: string;
  keep: string;
  unverified: string;
}

const ID_PREFIX = "p9-whatsapp";

const LINK_BUTTON_CLASSES =
  "inline-flex min-h-12 items-center self-start px-1 text-start font-semibold text-primary-text underline " +
  "underline-offset-[3px] [overflow-wrap:anywhere]";

/**
 * Corps du sous-écran « Connexion par WhatsApp » (ticket 040-c ; maquette `p9-connexion-whatsapp.md`, partie 2),
 * trois temps sur la même adresse :
 * 1. le numéro actuel **en entier** (S-071), isolé de gauche à droite, et « Changer de numéro » à contour (rien
 *    n'incite à changer) ;
 * 2. le nouveau numéro (écran du code commun, `WhatsAppCodeForm`, « +212 » fixe devant le champ comme sur P2), avec « Garder mon numéro », qui revient au premier
 *    temps et rend le focus à « Changer de numéro » ;
 * 3. le code reçu sur le **nouveau** numéro (même écran commun).
 *
 * Sans JavaScript, « Changer de numéro » est un lien vers `?changer` (le serveur rend le deuxième temps) et « Garder
 * mon numéro » revient à l'adresse sans paramètre, comme « Supprimer votre compte » de P11.
 */
export function WhatsAppLoginPanel({
  labels,
  formLabels,
  currentPhone,
  isProven,
  initialChanging,
  changeHref,
  keepHref,
  action,
  checkDelivery,
}: {
  labels: WhatsAppLoginLabels;
  formLabels: WhatsAppCodeLabels;
  /** Numéro actuel groupé (« +212 6 61 23 45 67 »), ou `null`. */
  currentPhone: string | null;
  isProven: boolean;
  initialChanging: boolean;
  changeHref: string;
  keepHref: string;
  action: WhatsAppCodeAction;
  /** Action qui rend l'état de l'envoi du code (ticket 056, CA2) : « numéro sans WhatsApp » après coup. */
  checkDelivery?: WhatsAppCodeDeliveryAction;
}) {
  const [isChanging, setIsChanging] = useState(initialChanging);
  const [toggleCount, setToggleCount] = useState(0);
  const isHydrated = useIsHydrated();
  const changeRef = useRef<HTMLAnchorElement>(null);

  // Après un appui (jamais à l'arrivée) : au deuxième temps, le champ du numéro ; au retour, « Changer de numéro ».
  useEffect(() => {
    if (toggleCount === 0) return;
    if (isChanging) document.getElementById(`${ID_PREFIX}-phone`)?.focus();
    else changeRef.current?.focus();
  }, [toggleCount, isChanging]);

  const toggle = (next: boolean) => {
    setIsChanging(next);
    setToggleCount((count) => count + 1);
  };

  if (!isChanging) {
    return (
      <div className="flex flex-col gap-5">
        <p className="text-text-muted">{labels.intro}</p>
        {currentPhone ? (
          <dl className="flex flex-col gap-1 rounded-card border border-border bg-surface p-4 shadow-card">
            <dt className="text-message text-text-muted">{labels.current}</dt>
            <dd className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <bdi dir="ltr" className="text-subtitle font-semibold tabular-nums [overflow-wrap:anywhere]">
                {currentPhone}
              </bdi>
              {isProven ? null : <span className="text-small text-text-muted">{labels.unverified}</span>}
            </dd>
          </dl>
        ) : null}
        <a
          ref={changeRef}
          href={changeHref}
          data-hydrated={isHydrated ? "" : undefined}
          onClick={(event) => {
            event.preventDefault();
            toggle(true);
          }}
          className={`${buttonClassName({ variant: "secondary", isBlock: true })} @min-[56em]/frame:inline-flex @min-[56em]/frame:w-auto @min-[56em]/frame:self-start`}
        >
          {labels.change}
        </a>
      </div>
    );
  }

  return (
    <WhatsAppCodeForm
      action={action}
      checkDelivery={checkDelivery}
      labels={formLabels}
      idPrefix={ID_PREFIX}
      initialPhone=""
      phonePrefix="+212"
      codeTitleLevel={2}
      phoneStepHeading={<p className="text-text-muted">{labels.intro}</p>}
      phoneStepFooter={
        <a
          href={keepHref}
          onClick={(event) => {
            event.preventDefault();
            toggle(false);
          }}
          className={LINK_BUTTON_CLASSES}
        >
          {labels.keep}
        </a>
      }
    />
  );
}
