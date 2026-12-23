"use client";

import { type FormEvent, useRef } from "react";
import { useFormStatus } from "react-dom";
import { Spinner } from "./ui/button";
import { isolateName } from "./ui/isolated-name";

/**
 * Logo « G » de Google, dans ses quatre couleurs officielles (`styles/themes/google.css`), jamais changées ni
 * redimensionnées autrement que d'un bloc. Décoratif : le bouton se lit « Continuer avec Google » (maquette P1,
 * partie 6).
 */
function GoogleLogo() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 48 48" className="size-[1.125rem] shrink-0">
      <path
        fill="var(--google-logo-red)"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="var(--google-logo-blue)"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="var(--google-logo-yellow)"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="var(--google-logo-green)"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

const BUTTON_CLASSES = [
  "flex w-full min-h-13 max-w-full items-center justify-center gap-2.5 rounded-button border",
  "border-[var(--google-button-border)] bg-[var(--google-button-bg)] text-[var(--google-button-text)]",
  "hover:bg-[var(--google-button-hover-bg)] ps-3 pe-3 py-2 text-center font-semibold leading-tight",
  "[overflow-wrap:anywhere] cursor-pointer aria-busy:cursor-progress",
].join(" ");

function GoogleButton({ label, describedBy }: { label: string; describedBy?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      aria-busy={pending || undefined}
      aria-describedby={describedBy}
      className={BUTTON_CLASSES}
    >
      {/* En cours : le rond remplace le logo, le libellé reste (le départ vers Google est presque immédiat). */}
      {pending ? <Spinner /> : <GoogleLogo />}
      {/* « Google » isolé dans le libellé arabe (maquette C6, partie 12.3). */}
      <span>{isolateName(label)}</span>
    </button>
  );
}

/**
 * Bouton « Continuer avec Google » (clé commune `authGoogle.continue`, ticket 013 ; repris par C6 au ticket 027-g),
 * dans son propre formulaire : il ne doit jamais se trouver dans un formulaire de code. Il a l'allure imposée par
 * Google (fond blanc, bord gris, logo officiel), pas la couleur du produit.
 *
 * `action` : action serveur de l'écran, qui calcule elle-même l'adresse d'arrivée et celle de l'échec (rien de
 * propre à P1 ici) puis renvoie vers Google ; marche sans JavaScript. `hiddenFields` : ce que l'action relit et
 * contrôle (par ex. `retour`). `describedBy` : identifiant de l'aide affichée sous le bouton (C6, ticket 027-g). Hors
 * ligne ou départ déjà en cours : rien ne part (l'écran affiche déjà « hors ligne »).
 */
export function GoogleContinueForm({
  action,
  label,
  hiddenFields = {},
  describedBy,
}: {
  action: (formData: FormData) => void | Promise<void>;
  label: string;
  hiddenFields?: Record<string, string>;
  describedBy?: string;
}) {
  const isSubmittingRef = useRef(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (isSubmittingRef.current || !navigator.onLine) {
      event.preventDefault();
      return;
    }
    isSubmittingRef.current = true;
    // Si la page reste là (retour arrière, échec du réseau), un nouvel appui redevient possible un peu plus tard.
    window.setTimeout(() => {
      isSubmittingRef.current = false;
    }, 5000);
  };

  return (
    <form action={action} onSubmit={handleSubmit} className="flex flex-col">
      {Object.entries(hiddenFields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <GoogleButton label={label} describedBy={describedBy} />
    </form>
  );
}
