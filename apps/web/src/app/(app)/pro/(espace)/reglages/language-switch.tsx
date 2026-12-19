"use client";

import type { AppLocale } from "@rdv/i18n";
import { type FormEvent, useActionState, useState } from "react";
import { useIsOnline } from "../../../../../components/browser-state";
import { useSendFailureSafeAction } from "../../../../../components/send-failure";
import { GlobeIcon } from "../../../../../components/ui/icons";
import { Message } from "../../../../../components/ui/message";
import { LANGUAGE_FIELD } from "../../../../../pro-settings/language-field";
import { switchLanguageAction } from "./actions";
import { SETTINGS_ROW_ICON_CLASSES, SettingsRowText } from "./settings-row";

const INITIAL_SWITCH_STATE = { isFailed: false };

/** Envoi qui n'aboutit pas (coupure du réseau, BUG-011) : `proSettings.language.error`, la langue ne change pas. */
const toSwitchFailed = () => ({ isFailed: true });

/** Textes de la ligne « Langue », déjà traduits par la page. */
export interface LanguageSwitchLabels {
  /** « Langue » (`common.language.label`). */
  label: string;
  /** Langue actuelle, écrite dans sa langue (`common.language.fr` ou `.ar`). */
  currentName: string;
  /** `proSettings.language.hint`. */
  hint: string;
  /** L'autre langue, écrite dans cette langue (« العربية » ou « Français »). */
  otherName: string;
  /** Texte lu seulement, dans la langue actuelle (« (passer en arabe) »). */
  switchLabel: string;
  offline: string;
  error: string;
}

/**
 * Ligne « Langue » des Réglages (ticket 020, CA4 ; maquette P9, critère 3) : au bout de la ligne, l'autre langue
 * écrite dans sa langue ; un appui l'enregistre sur le compte, pose le cookie de langue et rouvre les Réglages
 * dans cette langue. Un bouton d'un petit formulaire : il marche sans JavaScript. Hors ligne, rien n'est envoyé
 * (`common.offline`) ; si l'enregistrement échoue, `proSettings.language.error`, et la langue ne change pas.
 *
 * Libellé de l'autre langue dans la police du système, comme le lien de langue des autres écrans (ticket 032-b,
 * CA10) : un seul mot dans l'autre alphabet ne fait pas télécharger la police du thème pour cet alphabet.
 */
export function LanguageSwitch({
  labels,
  currentLocale,
  otherLocale,
}: {
  labels: LanguageSwitchLabels;
  currentLocale: AppLocale;
  otherLocale: AppLocale;
}) {
  const [state, formAction, isPending] = useActionState(
    useSendFailureSafeAction(switchLanguageAction, toSwitchFailed),
    INITIAL_SWITCH_STATE,
  );
  const isOnline = useIsOnline();
  const [isOfflineAttempt, setIsOfflineAttempt] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (navigator.onLine) return;
    event.preventDefault();
    setIsOfflineAttempt(true);
  }

  // L'encadré « hors ligne » disparaît au retour du réseau ; l'erreur du serveur reste jusqu'au prochain essai.
  const isOfflineShown = isOfflineAttempt && !isOnline;
  const isErrorShown = state.isFailed && !isPending && !isOfflineShown;

  return (
    <div className="flex flex-col">
      <div className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-1 px-4.5 py-3 @max-[20em]/settings:px-3">
        <GlobeIcon className={`text-primary-text ${SETTINGS_ROW_ICON_CLASSES}`} />
        <span className="flex min-w-0 grow basis-[12em]">
          <SettingsRowText
            label={labels.label}
            value={
              <>
                {labels.currentName}
                <span className="block">{labels.hint}</span>
              </>
            }
          />
        </span>
        <form action={formAction} onSubmit={handleSubmit}>
          <input type="hidden" name={LANGUAGE_FIELD} value={otherLocale} />
          <button
            type="submit"
            lang={otherLocale}
            aria-busy={isPending || undefined}
            className="inline-flex min-h-12 cursor-pointer items-center px-1 font-[family-name:var(--font-system)] font-semibold text-primary-text underline underline-offset-[3px]"
          >
            {labels.otherName}
            <span className="sr-only" lang={currentLocale}>
              {" "}
              {labels.switchLabel}
            </span>
          </button>
        </form>
      </div>
      {isOfflineShown || isErrorShown ? (
        <div className="px-4.5 pb-3 @max-[20em]/settings:px-3">
          {isOfflineShown ? (
            <Message variant="offline">{labels.offline}</Message>
          ) : (
            <Message variant="error">{labels.error}</Message>
          )}
        </div>
      ) : null}
    </div>
  );
}
