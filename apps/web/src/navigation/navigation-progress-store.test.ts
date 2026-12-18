import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ANNOUNCE_DELAY_MS,
  FADE_OUT_MS,
  type LinkClick,
  NavigationProgressStore,
  SHOW_DELAY_MS,
  linkTargetOf,
  navigationTargetOf,
  pageKeyOf,
} from "./navigation-progress-store";

const PAGE = "https://rendo.example/pro";

function click(href: string, overrides: Partial<LinkClick> = {}): LinkClick {
  return {
    href,
    target: "",
    hasDownload: false,
    button: 0,
    hasModifier: false,
    isDefaultPrevented: false,
    ...overrides,
  };
}

describe("pageKeyOf", () => {
  it("garde le chemin et la recherche, remise en forme comme useSearchParams()", () => {
    expect(pageKeyOf("/pro/clients", "")).toBe("/pro/clients");
    expect(pageKeyOf("/pro/clients", "?")).toBe("/pro/clients");
    expect(pageKeyOf("/pro/clients", "?q=a%20b&n=100")).toBe("/pro/clients?q=a+b&n=100");
    expect(pageKeyOf("/pro/clients", "q=a+b&n=100")).toBe("/pro/clients?q=a+b&n=100");
  });
});

describe("navigationTargetOf", () => {
  it("rend l'écran visé par un appui ordinaire (adresse relative ou complète)", () => {
    expect(navigationTargetOf(click("/pro/clients"), PAGE)).toBe("/pro/clients");
    expect(navigationTargetOf(click("https://rendo.example/pro/lien#haut"), PAGE)).toBe("/pro/lien");
    expect(navigationTargetOf(click("clients?n=100"), "https://rendo.example/pro/")).toBe(
      "/pro/clients?n=100",
    );
    expect(navigationTargetOf(click("/pro/clients", { target: "_self" }), PAGE)).toBe("/pro/clients");
  });

  it("ignore un appui qui ne change pas d'écran dans cet onglet", () => {
    expect(navigationTargetOf(click("/pro/clients", { button: 1 }), PAGE)).toBeNull();
    expect(navigationTargetOf(click("/pro/clients", { hasModifier: true }), PAGE)).toBeNull();
    expect(navigationTargetOf(click("/pro/clients", { target: "_blank" }), PAGE)).toBeNull();
    expect(navigationTargetOf(click("/pro/clients", { hasDownload: true }), PAGE)).toBeNull();
    expect(navigationTargetOf(click("/pro/clients", { isDefaultPrevented: true }), PAGE)).toBeNull();
    expect(navigationTargetOf(click("https://autre.example/pro/clients"), PAGE)).toBeNull();
    expect(navigationTargetOf(click("mailto:contact@rendo.example"), PAGE)).toBeNull();
  });

  it("ignore un lien vers l'écran affiché ou un simple fragment", () => {
    expect(navigationTargetOf(click("/pro"), PAGE)).toBeNull();
    expect(navigationTargetOf(click("#contenu"), PAGE)).toBeNull();
    expect(navigationTargetOf(click("/pro/clients?q=a%20b"), "https://rendo.example/pro/clients?q=a+b")).toBe(
      null,
    );
  });
});

describe("linkTargetOf", () => {
  it("lien de Next.js : écran visé, ou rien pour l'écran affiché", () => {
    expect(linkTargetOf("/pro/clients?n=100", "https://rendo.example/pro/clients")).toBe(
      "/pro/clients?n=100",
    );
    expect(linkTargetOf("/pro/clients", "https://rendo.example/pro/clients")).toBeNull();
  });
});

describe("NavigationProgressStore", () => {
  let store: NavigationProgressStore;

  /** Appui depuis l'écran `from` vers `to`. */
  function clickFrom(from: string, to: string) {
    store.pageChanged(from);
    return store.clickLink(to);
  }

  beforeEach(() => {
    vi.useFakeTimers();
    store = new NavigationProgressStore();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("au repos et côté serveur : aucune barre, rien à lire", () => {
    expect(store.getSnapshot()).toEqual({ phase: "idle", isAnnounced: false });
    expect(store.getServerSnapshot()).toEqual({ phase: "idle", isAnnounced: false });
  });

  it("réseau rapide : l'écran arrive avant 100 ms, la barre ne se montre jamais", () => {
    clickFrom("/pro", "/pro/clients");
    expect(store.getSnapshot().phase).toBe("waiting");
    vi.advanceTimersByTime(SHOW_DELAY_MS - 1);
    store.pageChanged("/pro/clients");
    expect(store.getSnapshot()).toEqual({ phase: "idle", isAnnounced: false });
    vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
    expect(store.getSnapshot()).toEqual({ phase: "idle", isAnnounced: false });
  });

  it("réseau lent : barre à 100 ms, annonce à 1 s, fondu puis repos à l'arrivée", () => {
    const listener = vi.fn();
    store.subscribe(listener);
    clickFrom("/pro", "/pro/clients");
    vi.advanceTimersByTime(SHOW_DELAY_MS);
    expect(store.getSnapshot()).toEqual({ phase: "shown", isAnnounced: false });
    vi.advanceTimersByTime(ANNOUNCE_DELAY_MS - SHOW_DELAY_MS);
    expect(store.getSnapshot()).toEqual({ phase: "shown", isAnnounced: true });
    // Même écran (rendu à nouveau sans changer d'adresse) : l'attente continue.
    store.pageChanged("/pro");
    expect(store.getSnapshot().phase).toBe("shown");
    store.pageChanged("/pro/clients");
    expect(store.getSnapshot()).toEqual({ phase: "leaving", isAnnounced: false });
    vi.advanceTimersByTime(FADE_OUT_MS);
    expect(store.getSnapshot()).toEqual({ phase: "idle", isAnnounced: false });
    expect(listener).toHaveBeenCalled();
  });

  it("même lien rappuyé pendant l'attente : sans effet, l'annonce n'est faite qu'une fois", () => {
    expect(clickFrom("/pro", "/pro/clients")).toBe("follow");
    vi.advanceTimersByTime(500);
    expect(store.isDuplicate("/pro/clients")).toBe(true);
    expect(store.isDuplicate("/pro/lien")).toBe(false);
    expect(store.clickLink("/pro/clients")).toBe("duplicate");
    vi.advanceTimersByTime(ANNOUNCE_DELAY_MS - 500);
    expect(store.getSnapshot().isAnnounced).toBe(true);
  });

  it("autre lien pendant l'attente : le dernier compte, la barre continue sans repartir", () => {
    clickFrom("/pro", "/pro/clients");
    vi.advanceTimersByTime(SHOW_DELAY_MS);
    expect(store.clickLink("/pro/lien")).toBe("follow");
    expect(store.getSnapshot().phase).toBe("shown");
    // L'ancien lien redevient un « autre lien » : il n'est plus bloqué.
    expect(store.isDuplicate("/pro/clients")).toBe(false);
    expect(store.clickLink("/pro/clients")).toBe("follow");
    vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
    expect(store.getSnapshot().isAnnounced).toBe(true);
  });

  it("une fois arrivé, le même lien redevient un appui ordinaire", () => {
    clickFrom("/pro", "/pro/clients");
    store.pageChanged("/pro/clients");
    expect(store.isDuplicate("/pro/clients")).toBe(false);
    expect(store.clickLink("/pro")).toBe("follow");
    store.pageChanged("/pro");
    expect(store.clickLink("/pro/clients")).toBe("follow");
  });

  it("« retour » du navigateur ou coupure du réseau : la barre disparaît", () => {
    clickFrom("/pro", "/pro/clients");
    vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
    store.cancelLink();
    expect(store.getSnapshot()).toEqual({ phase: "leaving", isAnnounced: false });
    expect(store.isDuplicate("/pro/clients")).toBe(false);
    vi.advanceTimersByTime(FADE_OUT_MS);
    expect(store.getSnapshot().phase).toBe("idle");
    store.cancelLink();
    expect(store.getSnapshot().phase).toBe("idle");
  });

  it("nouvel appui pendant le fondu : la barre revient tout de suite", () => {
    clickFrom("/pro", "/pro/clients");
    vi.advanceTimersByTime(SHOW_DELAY_MS);
    store.pageChanged("/pro/clients");
    expect(store.getSnapshot().phase).toBe("leaving");
    store.clickLink("/pro");
    expect(store.getSnapshot().phase).toBe("shown");
    vi.advanceTimersByTime(FADE_OUT_MS);
    expect(store.getSnapshot().phase).toBe("shown");
  });

  it("travail d'un écran (période de l'agenda) : même barre ; fin idempotente, la barre attend le dernier", () => {
    const first = store.beginWork();
    vi.advanceTimersByTime(SHOW_DELAY_MS);
    expect(store.getSnapshot().phase).toBe("shown");
    const second = store.beginWork();
    first();
    first();
    expect(store.getSnapshot().phase).toBe("shown");
    second();
    expect(store.getSnapshot().phase).toBe("leaving");
  });

  it("un lien et un travail en même temps : la barre reste tant que l'un des deux attend", () => {
    clickFrom("/pro", "/pro?date=2026-12-19");
    const done = store.beginWork();
    store.pageChanged("/pro?date=2026-12-19");
    vi.advanceTimersByTime(SHOW_DELAY_MS);
    expect(store.getSnapshot().phase).toBe("shown");
    done();
    expect(store.getSnapshot().phase).toBe("leaving");
  });
});
