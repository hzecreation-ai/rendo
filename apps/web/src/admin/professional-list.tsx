"use client";

import { type KeyboardEvent, useMemo, useState } from "react";
import { useIsHydrated, useIsOnline } from "../components/browser-state";
import { NextIcon, SearchIcon } from "../components/ui/icons";
import { Message } from "../components/ui/message";
import { adminRecordPath } from "./admin-address";
import type { ProfessionalListItem } from "./professional-list-view";
import { matchesProfessionalSearch } from "./professional-search";
import { CARD_CLASSES, StatusTag } from "./status-tag";

const SEARCH_ID = "admin-search";

/**
 * Même gabarit que les lignes de P7 : une ligne sur ordinateur, trois au téléphone, où le chevron occupe le bout. Sous
 * 21 em (petit écran, police agrandie), pas de chevron. Contour du focus vers l'intérieur : la liste coupe ce qui dépasse.
 */
const ROW_CLASSES =
  "grid min-h-12 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 px-4 py-3.5 text-text no-underline " +
  "hover:bg-primary-soft focus-visible:-outline-offset-3 @max-[21em]/list:grid-cols-[minmax(0,1fr)] " +
  "@min-[48em]/list:min-h-16 @min-[48em]/list:grid-cols-[minmax(0,1.6fr)_13em_minmax(0,1.4fr)_auto] " +
  "@min-[48em]/list:px-5 @min-[48em]/list:py-3";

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

/** Toute la ligne est un seul lien vers la fiche (A3) ; lien ordinaire : aucune fiche n'est chargée d'avance. */
function ProfessionalRow({ item }: { item: ProfessionalListItem }) {
  return (
    <li>
      <a href={adminRecordPath(item.id)} className={ROW_CLASSES}>
        <span className="col-start-1 font-semibold [overflow-wrap:anywhere]">
          <bdi dir="auto">{item.name}</bdi>
        </span>
        <span className="col-start-1 @min-[48em]/list:col-start-2">
          <StatusTag state={item.state} text={item.statusText} />
        </span>
        {item.dueText === null ? null : (
          <span className="col-start-1 flex flex-col text-message @min-[48em]/list:col-start-3">
            <span>{item.dueText}</span>
            {item.planText === null ? null : <span>{item.planText}</span>}
            {item.suspensionText === null ? null : (
              <span className="font-semibold">{item.suspensionText}</span>
            )}
          </span>
        )}
        <NextIcon className="col-start-2 row-span-3 row-start-1 text-text-muted @max-[21em]/list:hidden @min-[48em]/list:col-start-4 @min-[48em]/list:row-span-1" />
      </a>
    </li>
  );
}
