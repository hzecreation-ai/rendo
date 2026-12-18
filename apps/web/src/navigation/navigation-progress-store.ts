// Indicateur de chargement commun de l'espace du professionnel (ticket 046 ; maquette
// `docs/design/maquettes/indicateur-de-chargement.md`, direction A validée par le porteur le 2026-12-18).
// Ce fichier ne contient que la logique, sans React ni DOM : le composant `navigation-progress.tsx` la branche sur
// les clics et sur l'adresse affichée.

/** La barre n'apparaît qu'après 100 ms d'attente : rien ne clignote quand le réseau est rapide (partie 2). */
export const SHOW_DELAY_MS = 100;
/** « Chargement… » n'est lu qu'après une seconde d'attente, une seule fois par changement d'écran (partie 8). */
export const ANNOUNCE_DELAY_MS = 1000;
/** Fondu de la barre à l'arrivée de l'écran suivant (partie 2). */
export const FADE_OUT_MS = 150;

/**
 * Étape de la barre : `idle` (rien), `waiting` (attente de moins de 100 ms, rien d'affiché), `shown` (barre qui
 * court), `leaving` (fondu de sortie, l'écran suivant est là).
 */
export type ProgressPhase = "idle" | "waiting" | "shown" | "leaving";

export interface ProgressSnapshot {
  phase: ProgressPhase;
  /** Vrai quand « Chargement… » doit être lu (attente de plus d'une seconde). */
  isAnnounced: boolean;
}

const IDLE: ProgressSnapshot = { phase: "idle", isAnnounced: false };

/** Clic sur un lien, réduit à ce qui décide s'il change d'écran dans la même page. */
export interface LinkClick {
  href: string;
  /** Attribut `target` du lien (`""` s'il n'y en a pas). */
  target: string;
  hasDownload: boolean;
  /** Bouton de la souris (0 : principal ; Entrée au clavier donne aussi 0). */
  button: number;
  /** Ctrl, Maj, Alt ou Cmd enfoncé : ouverture dans un autre onglet ou une autre fenêtre. */
  hasModifier: boolean;
  isDefaultPrevented: boolean;
}

/**
 * Clé d'un écran : chemin et recherche, sans le fragment (`#…`). La recherche est remise en forme par
 * `URLSearchParams`, comme le fait `useSearchParams()` de Next.js : une même adresse donne toujours la même clé.
 */
export function pageKeyOf(pathname: string, search: string): string {
  const query = new URLSearchParams(search).toString();
  return query ? `${pathname}?${query}` : pathname;
}

/**
 * Écran visé par un clic, ou `null` si le clic ne change pas d'écran dans cet onglet : autre bouton ou touche
 * enfoncée, nouvel onglet, téléchargement, autre site, ou même écran (lien vers soi-même, simple fragment).
 */
export function navigationTargetOf(click: LinkClick, currentUrl: string): string | null {
  if (click.isDefaultPrevented || click.button !== 0 || click.hasModifier || click.hasDownload) return null;
  if (click.target !== "" && click.target !== "_self") return null;
  let target: URL;
  let current: URL;
  try {
    current = new URL(currentUrl);
    target = new URL(click.href, current);
  } catch {
    return null;
  }
  if (target.origin !== current.origin) return null;
  const targetKey = pageKeyOf(target.pathname, target.search);
  return targetKey === pageKeyOf(current.pathname, current.search) ? null : targetKey;
}

/** Écran visé par un lien de Next.js au moment où il navigue (`onNavigate`) : appui ordinaire, sans `target`. */
export function linkTargetOf(href: string, currentUrl: string): string | null {
  return navigationTargetOf(
    { href, target: "", hasDownload: false, button: 0, hasModifier: false, isDefaultPrevented: false },
    currentUrl,
  );
}

/** Résultat d'un clic pendant ou hors d'une attente. */
export type LinkClickOutcome =
  /** Même lien rappuyé pendant l'attente : sans effet (une seule navigation, ticket 046, CA3). */
  | "duplicate"
  /** Navigation à laisser faire (premier appui, ou autre lien : le dernier appui compte). */
  | "follow";

type Timer = ReturnType<typeof setTimeout>;

/**
 * État de la barre de chargement. Deux sortes d'attentes la font courir :
 * - un **lien** appuyé : l'attente dure tant que l'écran affiché est celui d'où l'on est parti ;
 * - un **travail** signalé par un écran qui charge lui-même ses données (changement de période de l'agenda).
 * La barre apparaît 100 ms après le début de l'attente, « Chargement… » est lu après une seconde, une seule fois ;
 * un second appui ne relance ni la barre ni l'annonce.
 */
export class NavigationProgressStore {
  /** Écran affiché (clé de `pageKeyOf`), donné par le composant à chaque changement d'adresse. */
  private page: string | null = null;
  private link: { from: string; to: string } | null = null;
  private readonly works = new Set<object>();
  private snapshot: ProgressSnapshot = IDLE;
  private readonly listeners = new Set<() => void>();
  private showTimer: Timer | null = null;
  private announceTimer: Timer | null = null;
  private leaveTimer: Timer | null = null;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly getSnapshot = (): ProgressSnapshot => this.snapshot;

  /** Page envoyée par le serveur : jamais de barre (elle n'existe qu'avec JavaScript, CA4). */
  readonly getServerSnapshot = (): ProgressSnapshot => IDLE;

  /** Ce lien est-il déjà attendu depuis l'écran affiché ? (même lien rappuyé : sans effet, CA3) */
  isDuplicate(target: string): boolean {
    return this.link !== null && this.link.from === this.page && this.link.to === target;
  }

  /** Appui sur un lien vers `target` (navigation lancée) depuis l'écran affiché. */
  clickLink(target: string): LinkClickOutcome {
    if (this.isDuplicate(target)) return "duplicate";
    this.link = { from: this.page ?? "", to: target };
    this.update();
    return "follow";
  }

  /** L'écran affiché est maintenant `currentKey` : l'attente d'un lien prend fin dès qu'on a quitté l'écran de départ. */
  pageChanged(currentKey: string): void {
    this.page = currentKey;
    if (this.link === null || this.link.from === currentKey) return;
    this.link = null;
    this.update();
  }

  /** Fin de l'attente d'un lien sans nouvel écran (« retour » du navigateur, coupure du réseau). */
  cancelLink(): void {
    if (this.link === null) return;
    this.link = null;
    this.update();
  }

  /** Début d'un travail ; la fonction rendue le termine (plusieurs appels sans effet). */
  beginWork(): () => void {
    const token = {};
    this.works.add(token);
    this.update();
    return () => {
      if (this.works.delete(token)) this.update();
    };
  }

  private isBusy(): boolean {
    return this.link !== null || this.works.size > 0;
  }

  private update(): void {
    const { phase } = this.snapshot;
    if (this.isBusy()) {
      if (phase === "waiting" || phase === "shown") return;
      this.clearTimer("leaveTimer");
      if (phase === "leaving") {
        // Nouvel appui pendant le fondu : la barre revient tout de suite.
        this.set({ phase: "shown", isAnnounced: false });
      } else {
        this.set({ phase: "waiting", isAnnounced: false });
        this.showTimer = setTimeout(() => {
          this.showTimer = null;
          this.set({ ...this.snapshot, phase: "shown" });
        }, SHOW_DELAY_MS);
      }
      this.announceTimer = setTimeout(() => {
        this.announceTimer = null;
        this.set({ ...this.snapshot, isAnnounced: true });
      }, ANNOUNCE_DELAY_MS);
      return;
    }
    this.clearTimer("showTimer");
    this.clearTimer("announceTimer");
    if (phase === "shown") {
      this.set({ phase: "leaving", isAnnounced: false });
      this.leaveTimer = setTimeout(() => {
        this.leaveTimer = null;
        this.set(IDLE);
      }, FADE_OUT_MS);
    } else if (phase === "waiting") {
      this.set(IDLE);
    }
  }

  private clearTimer(name: "showTimer" | "announceTimer" | "leaveTimer"): void {
    const timer = this[name];
    if (timer !== null) clearTimeout(timer);
    this[name] = null;
  }

  private set(next: ProgressSnapshot): void {
    this.snapshot = next;
    for (const listener of this.listeners) listener();
  }
}

/** Barre unique de l'espace du professionnel, partagée par le composant et les écrans qui chargent eux-mêmes. */
export const navigationProgress = new NavigationProgressStore();
