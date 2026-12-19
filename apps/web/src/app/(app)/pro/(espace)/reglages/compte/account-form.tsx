"use client";

import {
  DISPLAY_NAME_MAX_LENGTH,
  PROFESSION_MAX_LENGTH,
  checkDisplayName,
  checkProfession,
  isProfileCounterShown,
  normalizeProfileText,
} from "@rdv/domain";
import { type FormEvent, type ReactNode, useActionState, useEffect, useRef, useState } from "react";
import { useIsBarSticky, useIsOnline } from "../../../../../../components/browser-state";
import { sentText, useSendFailureSafeAction } from "../../../../../../components/send-failure";
import { Button } from "../../../../../../components/ui/button";
import { BackIcon, EyeOffIcon } from "../../../../../../components/ui/icons";
import { Message } from "../../../../../../components/ui/message";
import { WrappingTextField } from "../../../../../../components/ui/wrapping-text-field";
import { ProgressLink } from "../../../../../../navigation/progress-link";
// Types seulement : `account-flow.ts` est la logique du serveur.
import type { AccountFormErrors, AccountFormState } from "../../../../../../pro-account/account-flow";
import { fillCounter } from "../../../../../../pro-profile/counter-template";
import { saveAccountAction } from "./actions";

/** Envoi qui n'aboutit pas (coupure du réseau, BUG-011) : l'encadré d'échec, la saisie gardée. */
function toAccountFailed(previous: AccountFormState, formData: FormData): AccountFormState {
  const sent = (name: keyof AccountFormState["values"]) =>
    formData.has(name) ? sentText(formData, name) : previous.values[name];
  return {
    values: { displayName: sent("displayName"), profession: sent("profession") },
    errors: {},
    isSaveFailed: true,
  };
}

/** Textes de l'écran, déjà traduits par la page (aucun fichier de traduction envoyé au navigateur). */
export interface AccountLabels {
  title: string;
  intro: string;
  /** Lien « Réglages » au-dessus du titre, sur ordinateur. */
  back: string;
  nameLabel: string;
  nameHint: string;
  professionLabel: string;
  optional: string;
  professionHint: string;
  /** « {n} caractères sur {max} », avec des repères à la place des nombres (`counter-template.ts`). */
  counterTemplate: string;
  /** `proAccount.linkUnchanged`, coupé autour du lien (écrit de gauche à droite, même en arabe). */
  linkUnchanged: { before: string; link: string; after: string };
  save: string;
  saving: string;
  offline: string;
  saveFailed: string;
  loginTitle: string;
  loginEmail: string;
  loginPhone: string;
  loginPrivate: string;
  /** Ticket 040-c : lien « Changer » (`proAccount.login.change`), lu `proAccount.login.changeLabel`. */
  loginChange: string;
  loginChangeLabel: string;
  /** Ticket 040-c, CA4 bis : mention d'un numéro seulement déclaré (`proAccount.login.unverified`). */
  loginUnverified: string;
  errors: Record<NonNullable<AccountFormErrors["displayName"] | AccountFormErrors["profession"]>, string>;
}

/** Ce qui sert à se connecter, en lecture seule (décision du PO du 2026-12-18). */
export interface AccountLogin {
  email: string;
  /** Numéro groupé (« +212 6 61 23 45 67 »), ou `null` s'il n'y en a pas. */
  phone: string | null;
  /**
   * Mention « Pas encore vérifié » à côté du numéro (ticket 040-c, CA4 bis) : numéro seulement déclaré, et seulement
   * avec l'interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` (décision du chef de projet du 2026-12-19 : éteint, aucun pro
   * ne peut encore prouver son numéro).
   */
  isPhoneUnverifiedShown: boolean;
  /**
   * Adresse du sous-écran « Connexion par WhatsApp » (ticket 040-c), ou `null` : interrupteur éteint, ou numéro pas
   * encore vérifié (sans bouton, maquette planche 5b).
   */
  changePhoneHref: string | null;
}

const FIELD_IDS = {
  displayName: "pro-account-name",
  profession: "pro-account-profession",
} as const;

const LOGIN_TITLE_ID = "pro-account-login-title";

/** Vérifications faites avant l'envoi (aucune requête si elles échouent) : mêmes règles que le serveur. */
function checkBeforeSending(values: { displayName: string; profession: string }): AccountFormErrors {
  const errors: AccountFormErrors = {};
  const nameError = checkDisplayName(normalizeProfileText(values.displayName));
  if (nameError) errors.displayName = nameError;
  const professionError = checkProfession(normalizeProfileText(values.profession));
  if (professionError) errors.profession = professionError;
  return errors;
}

/**
 * Formulaire de l'écran P11 « Votre compte » (ticket 034 ; maquette `p11-votre-compte.md`) : nom et métier (mêmes
 * champs et règles que P2), l'encadré « Votre lien ne change pas », une action « Enregistrer », puis la carte
 * « Pour vous connecter » en lecture seule. Tout passe par l'action serveur `saveAccountAction`.
 *
 * Mise en page :
 * - téléphone : une colonne ; « Enregistrer » dans la barre du bas, mais **après les champs dans l'ordre du code**
 *   (avant la carte « Pour vous connecter », maquette partie 6) : la carte de gauche est `display: contents` et la
 *   barre passe à la fin par `order` ;
 * - ordinateur : les champs et « Enregistrer » dans une carte à gauche, « Pour vous connecter » à droite.
 *
 * `deleteZone` : « Supprimer votre compte » (ticket 036), en bas de l'écran, hors du formulaire. Sur téléphone, la
 * barre « Enregistrer » disparaît tant que son encadré de confirmation est ouvert (maquette P11, CA 7).
 */
export function AccountForm({
  labels,
  initialState,
  login,
  backHref,
  deleteZone,
}: {
  labels: AccountLabels;
  initialState: AccountFormState;
  login: AccountLogin;
  backHref: string;
  deleteZone?: ReactNode;
}) {
  const [state, formAction, isPending] = useActionState(
    useSendFailureSafeAction(saveAccountAction, toAccountFailed),
    initialState,
  );

  // Champs non pilotés (`defaultValue`, comme P2) : sur réseau lent, ce qui est tapé avant le chargement des
  // scripts reste dans les champs. Les copies ci-dessous ne servent qu'au compteur.
  const [displayName, setDisplayName] = useState(state.values.displayName);
  const [profession, setProfession] = useState(state.values.profession);
  const nameRef = useRef<HTMLTextAreaElement>(null);
  const professionRef = useRef<HTMLTextAreaElement>(null);

  // Chaque réponse du serveur est un nouvel état : les champs sont remis à neuf avec les valeurs renvoyées (React
  // vide un formulaire non piloté après son action) et le focus est placé (méthode « état dérivé » de React).
  const [shownState, setShownState] = useState(state);
  const [responseCount, setResponseCount] = useState(0);
  const [clientErrors, setClientErrors] = useState<AccountFormErrors | null>(null);
  const [clientErrorCount, setClientErrorCount] = useState(0);
  if (shownState !== state) {
    setShownState(state);
    setResponseCount((count) => count + 1);
    setClientErrors(null);
    setDisplayName(state.values.displayName);
    setProfession(state.values.profession);
  }

  const isBarSticky = useIsBarSticky();
  const isOnline = useIsOnline();
  const errors = clientErrors ?? state.errors;
  const firstErrorField = (["displayName", "profession"] as const).find((field) => errors[field]);

  // À l'arrivée : compteur remis d'accord avec ce qui a déjà été tapé avant le chargement des scripts.
  useEffect(() => {
    syncCounters();
  }, []);

  function syncCounters() {
    setDisplayName(nameRef.current?.value ?? "");
    setProfession(professionRef.current?.value ?? "");
  }

  // Après une réponse du serveur ou un refus avant l'envoi : focus dans le premier champ en erreur.
  useEffect(() => {
    if (responseCount === 0 && clientErrorCount === 0) return;
    if (firstErrorField) document.getElementById(FIELD_IDS[firstErrorField])?.focus();
  }, [responseCount, clientErrorCount, firstErrorField]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // Hors ligne ou envoi déjà en cours : rien ne part (le message « hors ligne » est déjà affiché).
    if (isPending || !navigator.onLine) {
      event.preventDefault();
      return;
    }
    const found = checkBeforeSending({
      displayName: nameRef.current?.value ?? "",
      profession: professionRef.current?.value ?? "",
    });
    if (Object.keys(found).length > 0) {
      event.preventDefault();
      setClientErrors(found);
      setClientErrorCount((count) => count + 1);
      return;
    }
    setClientErrors(null);
  };

  const counterFor = (value: string, max: number) =>
    isProfileCounterShown(value.length, max)
      ? fillCounter(labels.counterTemplate, value.length, max)
      : undefined;

  return (
    <main className="group/account mx-auto flex w-full max-w-[40rem] flex-1 flex-col gap-6 px-4 pt-4 pb-0 @min-[56em]/frame:mx-0 @min-[56em]/frame:max-w-[62em] @min-[56em]/frame:px-10 @min-[56em]/frame:pt-8 @min-[56em]/frame:pb-10">
      <div className="flex flex-col gap-2">
        <a
          href={backHref}
          className="hidden min-h-12 items-center gap-1.5 self-start px-1 font-semibold text-primary-text underline underline-offset-[3px] @min-[56em]/frame:inline-flex"
        >
          <BackIcon className="rtl:-scale-x-100" />
          {labels.back}
        </a>
        <h1 className="font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere] @min-[56em]/frame:text-title-lg">
          {labels.title}
        </h1>
        <p className="text-text-muted">{labels.intro}</p>
      </div>

      <form
        action={formAction}
        onSubmit={handleSubmit}
        noValidate
        aria-busy={isPending || undefined}
        className="-mx-4 flex flex-1 flex-col gap-6 @min-[56em]/frame:mx-0 @min-[56em]/frame:grid @min-[56em]/frame:flex-none @min-[56em]/frame:grid-cols-[minmax(0,1fr)_minmax(0,22em)] @min-[56em]/frame:items-start"
      >
        {/* Carte de gauche (ordinateur) ; sur téléphone ses enfants rejoignent la colonne du formulaire. */}
        <div className="contents @min-[56em]/frame:flex @min-[56em]/frame:flex-col @min-[56em]/frame:gap-5 @min-[56em]/frame:rounded-card @min-[56em]/frame:border @min-[56em]/frame:border-border @min-[56em]/frame:bg-surface @min-[56em]/frame:p-5 @min-[56em]/frame:shadow-card">
          <div className="flex flex-col gap-6 px-4 @min-[56em]/frame:gap-5 @min-[56em]/frame:px-0">
            {isOnline ? null : <Message variant="offline">{labels.offline}</Message>}
            {state.isSaveFailed && !clientErrors ? (
              <Message variant="error">{labels.saveFailed}</Message>
            ) : null}
            <WrappingTextField
              id={FIELD_IDS.displayName}
              name="displayName"
              label={labels.nameLabel}
              hint={labels.nameHint}
              error={errors.displayName ? labels.errors[errors.displayName] : undefined}
              counter={counterFor(displayName, DISPLAY_NAME_MAX_LENGTH)}
              key={`name-${responseCount}`}
              ref={nameRef}
              defaultValue={state.values.displayName}
              onInput={syncCounters}
              maxLength={DISPLAY_NAME_MAX_LENGTH}
              autoComplete="name"
              readOnly={isPending}
            />
            <WrappingTextField
              id={FIELD_IDS.profession}
              name="profession"
              label={
                <>
                  {labels.professionLabel}{" "}
                  <span className="font-normal text-text-muted">{labels.optional}</span>
                </>
              }
              hint={labels.professionHint}
              error={errors.profession ? labels.errors[errors.profession] : undefined}
              counter={counterFor(profession, PROFESSION_MAX_LENGTH)}
              key={`profession-${responseCount}`}
              ref={professionRef}
              defaultValue={state.values.profession}
              onInput={syncCounters}
              maxLength={PROFESSION_MAX_LENGTH}
              autoComplete="organization-title"
              readOnly={isPending}
            />
            {/* Toujours visible, même avant une modification : c'est la crainte n° 1 (décision du PO). */}
            <Message variant="info">
              {labels.linkUnchanged.before}
              <bdi dir="ltr" className="font-semibold [overflow-wrap:anywhere]">
                {labels.linkUnchanged.link}
              </bdi>
              {labels.linkUnchanged.after}
            </Message>
          </div>
          {/* Téléphone : barre du bas, fixée seulement si l'écran a assez de hauteur ; ordinateur : fin de la carte. */}
          <div
            className={[
              "order-last border-t border-border bg-surface px-4 pt-3 pb-4",
              isBarSticky ? "sticky bottom-0" : "",
              // Encadré « Supprimer votre compte ? » ouvert (ticket 036) : plus de barre sur téléphone.
              "@max-[56em]/frame:group-has-[[data-delete-confirm]]/account:hidden",
              "@min-[56em]/frame:static! @min-[56em]/frame:order-none @min-[56em]/frame:flex @min-[56em]/frame:justify-end @min-[56em]/frame:border-0 @min-[56em]/frame:bg-transparent @min-[56em]/frame:p-0",
            ].join(" ")}
          >
            <Button
              type="submit"
              isLoading={isPending}
              loadingLabel={labels.saving}
              className="flex w-full @min-[56em]/frame:inline-flex @min-[56em]/frame:w-auto"
            >
              {labels.save}
            </Button>
          </div>
        </div>

        <section
          aria-labelledby={LOGIN_TITLE_ID}
          className="mx-4 flex flex-col gap-3 rounded-card border border-border bg-surface p-4 shadow-card @min-[56em]/frame:mx-0 @min-[56em]/frame:p-5"
        >
          <h2 id={LOGIN_TITLE_ID} className="text-subtitle leading-snug font-semibold">
            {labels.loginTitle}
          </h2>
          <dl className="flex flex-col gap-3">
            <div>
              <dt className="text-message text-text-muted">{labels.loginEmail}</dt>
              <dd dir="ltr" className="font-semibold [overflow-wrap:anywhere] rtl:text-end">
                {login.email}
              </dd>
            </div>
            {login.phone ? (
              <div>
                <dt className="text-message text-text-muted">{labels.loginPhone}</dt>
                <dd className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <bdi dir="ltr" className="font-semibold tabular-nums [overflow-wrap:anywhere]">
                    {login.phone}
                  </bdi>
                  {login.isPhoneUnverifiedShown ? (
                    <span className="text-small text-text-muted">{labels.loginUnverified}</span>
                  ) : null}
                  {login.changePhoneHref ? (
                    <ProgressLink
                      href={login.changePhoneHref}
                      aria-label={labels.loginChangeLabel}
                      className="inline-flex min-h-12 items-center px-1 font-semibold text-primary-text underline underline-offset-[3px]"
                    >
                      {labels.loginChange}
                    </ProgressLink>
                  ) : null}
                </dd>
              </div>
            ) : null}
          </dl>
          <p className="flex items-start gap-1.5 text-small text-text-muted">
            <EyeOffIcon className="mt-[0.1em] size-[1.15em]" />
            <span>{labels.loginPrivate}</span>
          </p>
        </section>
      </form>
      {deleteZone ? (
        <div className="pb-8 @min-[56em]/frame:max-w-[40rem] @min-[56em]/frame:pb-0">{deleteZone}</div>
      ) : null}
    </main>
  );
}
