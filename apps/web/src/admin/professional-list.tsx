"use client";

import type { SubscriptionState } from "@rdv/domain";
import { type KeyboardEvent, useMemo, useState } from "react";
import { useIsHydrated, useIsOnline } from "../components/browser-state";
import {
  AlertIcon,
  CheckIcon,
  ClockIcon,
  DotsIcon,
  LockIcon,
  PauseIcon,
  SearchIcon,
  TrashIcon,
} from "../components/ui/icons";
import { Message } from "../components/ui/message";
import type { ProfessionalListItem } from "./professional-list-view";
import { matchesProfessionalSearch } from "./professional-search";

const SEARCH_ID = "admin-search";

/** L'état porte toujours une icône et un mot ; deux états de même couleur n'ont jamais la même icône (maquette A2). */
const STATUS_TAGS: Record<SubscriptionState, { classes: string; Icon: typeof AlertIcon }> = {
  GRACE: { classes: "bg-pending-bg text-pending", Icon: AlertIcon },
  TRIAL: { classes: "bg-primary-soft text-primary-text", Icon: ClockIcon },
  ACTIVE: { classes: "bg-success-bg text-success", Icon: CheckIcon },
  SUSPENDED_UNPAID: { classes: "bg-cancelled-bg text-cancelled", Icon: PauseIcon },
  SUSPENDED_MANUALLY: { classes: "bg-cancelled-bg text-cancelled", Icon: LockIcon },
  DELETING: { classes: "bg-cancelled-bg text-cancelled", Icon: TrashIcon },
  NOT_OPEN: {
    classes: "bg-surface text-text-muted shadow-[inset_0_0_0_1px_var(--color-border-input)]",
    Icon: DotsIcon,
  },
};

/** Même gabarit que les lignes de P7 : une ligne sur ordinateur, trois au téléphone. */
const ROW_CLASSES =
  "grid grid-cols-[minmax(0,1fr)] items-center gap-x-5 gap-y-1 px-4 py-3.5 @min-[48em]/list:min-h-16 " +
  "@min-[48em]/list:grid-cols-[minmax(0,1.6fr)_13em_minmax(0,1.4fr)] @min-[48em]/list:px-5 @min-[48em]/list:py-3";

export interface ProfessionalListTexts {
  title: string;
  search: string;
  noResult: string;
  resultCountOne: string;
  resultCountMany: string;
  offline: string;
}

/**
 * Liste des professionnels (écran A2, ticket 059-k) : la recherche filtre la liste chargée pendant la frappe, dans le
 * navigateur. Le champ n'a pas de nom et n'est dans aucun formulaire : rien ne peut aller dans l'adresse de la page.
 */
export function ProfessionalList({
  items,
  texts,
}: {
  items: readonly ProfessionalListItem[];
  texts: ProfessionalListTexts;
}) {
  const [typed, setTyped] = useState("");
  const isHydrated = useIsHydrated();
  const isOnline = useIsOnline();
  const shown = useMemo(() => items.filter((item) => matchesProfessionalSearch(item, typed)), [items, typed]);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Escape" || typed === "") return;
    event.preventDefault();
    setTyped("");
  }

  return (
    <div className="@container/list flex flex-col gap-5">
      {isOnline ? null : <Message variant="offline">{texts.offline}</Message>}
      <div role="search" className="flex flex-col gap-1.5">
        <label htmlFor={SEARCH_ID} className="font-semibold">
          {texts.search}
        </label>
        <div className="relative max-w-[32em]">
          <SearchIcon className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            id={SEARCH_ID}
            type="search"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            onKeyDown={handleKeyDown}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            dir="auto"
            data-hydrated={isHydrated ? "" : undefined}
            className="min-h-13 w-full min-w-0 rounded-control border-[1.5px] border-border-input bg-surface py-2 ps-11 pe-3.5 text-text focus-visible:outline-offset-2"
          />
        </div>
      </div>
      <div>
        {/* Toujours présent et jamais masqué : un message ajouté dans une zone déjà là est lu par les lecteurs d'écran. */}
        <div role="status">
          {shown.length === 0 ? (
            <p className={`${CARD_CLASSES} p-5`}>{texts.noResult}</p>
          ) : typed.trim() === "" ? null : (
            <span className="sr-only">
              {shown.length === 1
                ? texts.resultCountOne
                : texts.resultCountMany.replace("{count}", String(shown.length))}
            </span>
          )}
        </div>
        {shown.length > 0 ? (
          <ul aria-label={texts.title} className={`${CARD_CLASSES} divide-y divide-border overflow-hidden`}>
            {shown.map((item) => (
              <ProfessionalRow key={item.id} item={item} />
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

const CARD_CLASSES = "rounded-card border border-border bg-surface shadow-card";

/** Pas encore un lien : la fiche (A3) arrive au ticket 059-l, qui ajoute aussi le chevron de la maquette. */
function ProfessionalRow({ item }: { item: ProfessionalListItem }) {
  const { classes, Icon } = STATUS_TAGS[item.state];
  return (
    <li className={ROW_CLASSES}>
      <span className="font-semibold [overflow-wrap:anywhere]">
        <bdi dir="auto">{item.name}</bdi>
      </span>
      <span
        className={`inline-flex max-w-full items-center gap-1 justify-self-start rounded-tag px-2.5 py-0.5 text-small leading-normal font-semibold ${classes}`}
      >
        <Icon className="size-[1em]" strokeWidth={2.25} />
        {item.statusText}
      </span>
      {item.dueText === null ? null : (
        <span className="flex flex-col text-message">
          <span>{item.dueText}</span>
          {item.suspensionText === null ? null : <span className="font-semibold">{item.suspensionText}</span>}
        </span>
      )}
    </li>
  );
}
