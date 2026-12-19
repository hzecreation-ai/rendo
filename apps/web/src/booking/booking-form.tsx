"use client";

import {
  CLIENT_NAME_MAX_LENGTH,
  CLIENT_PHONE_INITIAL_VALUE,
  checkClientName,
  normalizeClientName,
} from "@rdv/domain";
import { type FormEvent, type ReactNode, useActionState, useEffect, useRef, useState } from "react";
import { useIsBarSticky, useIsHydrated, useIsOnline } from "../components/browser-state";
import { sentText, useSendFailureSafeAction } from "../components/send-failure";
import { Button } from "../components/ui/button";
import { Message } from "../components/ui/message";
import { TextField } from "../components/ui/text-field";
import { bookingDraftKey } from "./booking-paths";
// Types seulement : `booking-flow.ts` est la logique du serveur.
import type { BookingFieldErrors, BookingFormError, BookingFormState } from "./booking-flow";

/** Textes de C2, déjà traduits par la page (aucun fichier de traduction envoyé au navigateur). */
export interface BookingFormLabels {
  nameLabel: string;
  nameHelp: string;
  phoneLabel: string;
  phoneHelp: string;
  submit: string;
  submitting: string;
  offline: string;
  errors: Record<NonNullable<BookingFieldErrors["name"] | BookingFieldErrors["phone"]>, string>;
  formErrors: Record<BookingFormError, string>;
}

/** Champs cachés rendus par le serveur : le créneau affiché et la clé de réservation de cette page. */
export interface BookingHiddenFields {
  startsAt: string;
  mode: string;
  bookingKey: string;
}

/** Longueur de saisie du numéro : le plus long numéro international, avec ses espaces. */
const PHONE_INPUT_MAX_LENGTH = 24;

const FIELD_IDS = { name: "c2-name", phone: "c2-phone" } as const;

interface BookingDraft {
  name: string;
  phone: string;
}

function readDraft(slug: string): BookingDraft | null {
  try {
    const raw = window.sessionStorage.getItem(bookingDraftKey(slug));
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== "object") return null;
    const { name, phone } = parsed as Record<string, unknown>;
    return typeof name === "string" && typeof phone === "string" ? { name, phone } : null;
  } catch {
    return null;
  }
}

function writeDraft(slug: string, draft: BookingDraft): void {
  try {
    window.sessionStorage.setItem(bookingDraftKey(slug), JSON.stringify(draft));
  } catch {
    // Stockage refusé (navigation privée…) : la saisie n'est simplement pas gardée.
  }
}

/** Fuseau IANA du navigateur, ou rien (le serveur ne garde qu'un nom de fuseau connu). */
function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
  } catch {
    return "";
  }
}

/**
 * Envoi qui n'aboutit pas (coupure du réseau, BUG-011) : l'encadré `booking.error.failed`, la saisie gardée. La même
 * clé de réservation repartira au prochain appui : un seul rendez-vous si le premier envoi était arrivé.
 */
function toBookingFailed(_previous: BookingFormState, formData: FormData): BookingFormState {
  return {
    values: { name: sentText(formData, "name"), phone: sentText(formData, "phone") },
    errors: {},
    formError: "failed",
  };
}

/** Numéro laissé vide ou à « +212 » : refusé avant l'envoi (la forme complète n'est vérifiée que par le serveur). */
function isPhoneLeftEmpty(phone: string): boolean {
  const compact = phone.replace(/[\s.\-()]/g, "");
  return compact === "" || compact === "+" || compact === "+212";
}

/** Vérifications faites avant l'envoi : le nom en entier (mêmes règles que le serveur), le numéro s'il est vide. */
function checkBeforeSending(values: BookingDraft): BookingFieldErrors {
  const errors: BookingFieldErrors = {};
  const nameError = checkClientName(normalizeClientName(values.name));
  if (nameError) errors.name = nameError;
  if (isPhoneLeftEmpty(values.phone)) errors.phone = "invalidPhone";
  return errors;
}

/**
 * Formulaire de l'écran C2 (ticket 015 ; maquette `c2-vos-coordonnees.md`) : deux champs, la mention d'information
 * (`notice`, juste avant le bouton) et « Réserver ». Tout passe par l'action serveur ; ce composant fait l'affichage,
 * les vérifications avant l'envoi, le focus, la saisie gardée le temps de la visite, l'état « hors ligne » et
 * l'état « envoi en cours ». Sans JavaScript, c'est un formulaire HTML ordinaire.
 */
export function BookingForm({
  slug,
  action,
  initialState,
  hidden,
  labels,
  notice,
}: {
  slug: string;
  action: (state: BookingFormState, formData: FormData) => Promise<BookingFormState>;
  initialState: BookingFormState;
  hidden: BookingHiddenFields;
  labels: BookingFormLabels;
  /** Mention d'information (`booking.details.remindersNotice`), rendue par la page. */
  notice: ReactNode;
}) {
  const [state, formAction, isPending] = useActionState(
    useSendFailureSafeAction(action, toBookingFailed),
    initialState,
  );
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const formErrorRef = useRef<HTMLDivElement>(null);
  const timeZoneRef = useRef<HTMLInputElement>(null);

  // Chaque réponse du serveur est un nouvel état : les champs (non pilotés) sont remis à neuf avec les valeurs
  // renvoyées, et le focus est placé (méthode « état dérivé » de React, comme P2).
  const [shownState, setShownState] = useState(state);
  const [responseCount, setResponseCount] = useState(0);
  const [clientErrors, setClientErrors] = useState<BookingFieldErrors | null>(null);
  const [clientErrorCount, setClientErrorCount] = useState(0);
  if (shownState !== state) {
    setShownState(state);
    setResponseCount((count) => count + 1);
    setClientErrors(null);
  }

  const isBarSticky = useIsBarSticky();
  const isOnline = useIsOnline();
  const isHydrated = useIsHydrated();
  const errors = clientErrors ?? state.errors;
  const formError = clientErrors ? null : state.formError;
  const firstErrorField = (["name", "phone"] as const).find((field) => errors[field]);

  // À l'arrivée : saisie gardée remise dans les champs, sauf si le client a déjà commencé à taper avant le
  // chargement des scripts (CA1 bis).
  useEffect(() => {
    const draft = readDraft(slug);
    const name = nameRef.current;
    const phone = phoneRef.current;
    if (!draft || !name || !phone) return;
    const isUntouched = name.value === "" && phone.value === CLIENT_PHONE_INITIAL_VALUE;
    if (isUntouched && state === initialState && initialState.values.name === "") {
      name.value = draft.name;
      phone.value = draft.phone;
    }
    // Une seule fois, à l'arrivée.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Après une réponse du serveur ou un refus avant l'envoi : focus dans le premier champ en erreur, sinon sur
  // l'encadré d'erreur générale.
  useEffect(() => {
    if (responseCount === 0 && clientErrorCount === 0) return;
    if (firstErrorField) document.getElementById(FIELD_IDS[firstErrorField])?.focus();
    else if (formError) formErrorRef.current?.focus();
  }, [responseCount, clientErrorCount, firstErrorField, formError]);

  const saveDraft = () =>
    writeDraft(slug, { name: nameRef.current?.value ?? "", phone: phoneRef.current?.value ?? "" });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // Hors ligne ou envoi déjà en cours : rien ne part ; la saisie et la clé restent, « Réserver » renverra la même
    // demande au retour du réseau.
    if (isPending || !navigator.onLine) {
      event.preventDefault();
      return;
    }
    saveDraft();
    const found = checkBeforeSending({
      name: nameRef.current?.value ?? "",
      phone: phoneRef.current?.value ?? "",
    });
    if (Object.keys(found).length > 0) {
      event.preventDefault();
      setClientErrors(found);
      setClientErrorCount((count) => count + 1);
      return;
    }
    setClientErrors(null);
    // Fuseau du navigateur, gardé pour plus tard et jamais affiché (CA5) ; écrit juste avant l'envoi.
    if (timeZoneRef.current) timeZoneRef.current.value = browserTimeZone();
  };

  const errorText = (field: "name" | "phone") => {
    const error = errors[field];
    return error ? labels.errors[error] : undefined;
  };

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      onInput={saveDraft}
      noValidate
      className="flex flex-1 flex-col"
      // Repère « page prise en main » (BUG-010) : avant, le formulaire part en HTML ordinaire, sans le fuseau.
      data-hydrated={isHydrated ? "" : undefined}
    >
      <input type="hidden" name="startsAt" value={hidden.startsAt} />
      <input type="hidden" name="mode" value={hidden.mode} />
      <input type="hidden" name="bookingKey" value={hidden.bookingKey} />
      <input ref={timeZoneRef} type="hidden" name="clientTimeZone" defaultValue="" />
      <div className="flex flex-1 flex-col gap-5 px-4 pb-6 min-[56em]:px-6">
        {isOnline ? null : <Message variant="offline">{labels.offline}</Message>}
        {formError ? (
          <Message variant="error" ref={formErrorRef}>
            {labels.formErrors[formError]}
          </Message>
        ) : null}
        <TextField
          id={FIELD_IDS.name}
          name="name"
          label={labels.nameLabel}
          hint={labels.nameHelp}
          error={errorText("name")}
          key={`name-${responseCount}`}
          ref={nameRef}
          defaultValue={state.values.name}
          maxLength={CLIENT_NAME_MAX_LENGTH}
          autoComplete="name"
          enterKeyHint="next"
          readOnly={isPending}
        />
        <TextField
          id={FIELD_IDS.phone}
          name="phone"
          label={labels.phoneLabel}
          hint={labels.phoneHelp}
          error={errorText("phone")}
          key={`phone-${responseCount}`}
          ref={phoneRef}
          defaultValue={state.values.phone}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          enterKeyHint="send"
          textDirection="ltr"
          maxLength={PHONE_INPUT_MAX_LENGTH}
          readOnly={isPending}
          inputClassName="tabular-nums"
        />
        <div className="text-small text-text-muted">{notice}</div>
      </div>
      {/* Sur téléphone : barre du bas, fixée seulement si l'écran a assez de hauteur (30 em). Sur ordinateur : à la
          fin du formulaire, au début de la ligne. Dans l'ordre du code, après la mention. */}
      <div
        className={[
          "border-t border-border bg-surface px-4 pt-3 pb-4",
          isBarSticky ? "sticky bottom-0" : "",
          "min-[56em]:static! min-[56em]:border-0 min-[56em]:bg-transparent min-[56em]:px-6 min-[56em]:pt-0 min-[56em]:pb-12",
        ].join(" ")}
      >
        <Button
          type="submit"
          isLoading={isPending}
          loadingLabel={labels.submitting}
          className="flex w-full min-[56em]:inline-flex min-[56em]:w-auto min-[56em]:min-w-[12em]"
        >
          {labels.submit}
        </Button>
      </div>
    </form>
  );
}
