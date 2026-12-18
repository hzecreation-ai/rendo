"use client";

import { useRouter } from "next/navigation";
import {
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { Spinner } from "../components/ui/button";
import { SearchIcon } from "../components/ui/icons";
import { PRO_CLIENTS_PATH, SEARCH_PARAM, clientsHref } from "./clients-flow";

/** Attente après la dernière frappe avant de chercher (maquette P7, partie 6). */
const SEARCH_DELAY_MS = 300;

/**
 * Champ « Chercher un client » de l'écran P7 (ticket 019 ; maquette P7, parties 2 et 6). Sans JavaScript : un
 * formulaire GET (`?q=`), envoyé par Entrée. Avec : la liste se filtre pendant la frappe (300 ms après la dernière
 * touche), l'adresse est remplacée sans ajouter d'entrée à l'historique ni faire défiler ; Échap efface la recherche.
 * La recherche est faite par le serveur, qui ne la garde pas.
 */
export function ClientSearchField({
  id,
  label,
  hint,
  query,
}: {
  id: string;
  label: string;
  hint: string;
  /** Recherche de l'adresse, telle que le serveur l'a lue. */
  query: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(query);
  // Recherche en cours côté serveur : un rond qui tourne au bout du champ (la liste affichée reste en place).
  const [isPending, startTransition] = useTransition();
  const sent = useRef(query);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // La recherche a changé ailleurs (« Effacer la recherche », retour arrière) : le champ suit.
  useEffect(() => {
    if (query !== sent.current) {
      sent.current = query;
      setValue(query);
    }
  }, [query]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function search(next: string) {
    if (timer.current) clearTimeout(timer.current);
    sent.current = next.trim();
    startTransition(() => router.replace(clientsHref({ query: next }), { scroll: false }));
  }

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.value;
    setValue(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => search(next), SEARCH_DELAY_MS);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Escape" || value === "") return;
    event.preventDefault();
    setValue("");
    search("");
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    search(value);
  }

  return (
    <form
      role="search"
      method="get"
      action={PRO_CLIENTS_PATH}
      onSubmit={onSubmit}
      className="flex flex-col gap-1.5"
    >
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <div className="relative max-w-[28em]">
        <SearchIcon className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
        <input
          id={id}
          type="search"
          name={SEARCH_PARAM}
          value={value}
          onChange={onChange}
          onKeyDown={onKeyDown}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          dir="auto"
          aria-describedby={`${id}-hint`}
          className="min-h-13 w-full min-w-0 rounded-control border-[1.5px] border-border-input bg-surface py-2 ps-11 pe-11 text-text focus-visible:outline-offset-2"
        />
        {isPending ? (
          <span className="pointer-events-none absolute end-3.5 top-1/2 -translate-y-1/2 text-text-muted">
            <Spinner />
          </span>
        ) : null}
      </div>
      <p id={`${id}-hint`} className="text-small text-text-muted">
        {hint}
      </p>
    </form>
  );
}
