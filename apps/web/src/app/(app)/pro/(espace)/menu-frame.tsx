import { ProgressLink } from "../../../../navigation/progress-link";
import { initialsOf } from "@rdv/domain";
import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import { getLocale, getTranslations } from "next-intl/server";
import type { ComponentType, ReactNode, SVGProps } from "react";
import {
  PRO_ACCOUNT_PATH,
  PRO_CLIENTS_PATH,
  PRO_HOME_PATH,
  PRO_LINK_PATH,
  PRO_SETTINGS_PATH,
} from "../../../../auth/paths";
import { getSessionUser } from "../../../../auth/server";
import { ProductLogo } from "../../../../components/product-logo";
import { BackIcon, CalendarIcon, LinkIcon, PersonIcon, SettingsIcon } from "../../../../components/ui/icons";
import { splitAroundLink } from "../../../../pro-link/booking-link";
import { getProfessionalOfUser } from "../../../../server/request-professional";
import { CompactMenu } from "./compact-menu";
import { TabBarHeight } from "./tab-bar-height";

/** Entrée du menu de l'écran affiché (`aria-current="page"`). */
export type ProMenuEntry = "agenda" | "clients" | "link" | "settings";

/**
 * Écran secondaire (P6, ticket 018 ; maquette P6, partie 2.2) : sur téléphone, une barre du haut avec la flèche
 * retour et le titre de barre, à la place de l'en-tête, et **pas de menu du bas** (sa place va au bouton de l'écran) ;
 * sur ordinateur, le menu de côté reste.
 */
export interface SecondaryScreen {
  /** Adresse de la flèche retour. */
  backHref: string;
  /** Nom lu de la flèche (« Retour à l'agenda »). */
  backLabel: string;
  /** Titre de la barre (« Rendez-vous ») : un repère, pas le titre de la page ; masqué sous 21 em. */
  title: string;
}

interface MenuItem {
  key: ProMenuEntry;
  href: string;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}

/*
 * Largeurs, mesurées sur le cadre entier (`@container/frame`) : une requête de conteneur compte ses `em` dans la
 * taille de texte de la page, donc elle suit la police choisie par la personne (200 %), contrairement à une
 * requête `@media`.
 * - à partir de 56 em : menu sur le côté (ordinateur) ;
 * - de 21 à 56 em : menu en bas (téléphone) ;
 * - sous 21 em (320 px, ou police agrandie) : bouton « Menu » en haut. La maquette dit « 26 em » : un téléphone de
 *   360 px ne fait que 22,5 em et perdrait alors son menu du bas, ce que contredisent les planches ; 21 em garde le
 *   menu du bas à 360 px et passe au bouton à 320 px ou dès que la police grandit (écart noté au ticket 016-a).
 */

const SIDE_ENTRY_CLASSES =
  "flex min-h-12 items-center gap-3 rounded-slot border-solid border-current px-3.5 text-text " +
  "hover:bg-primary-soft aria-[current=page]:bg-primary-soft aria-[current=page]:font-semibold " +
  "aria-[current=page]:text-primary-text";

const TAB_ENTRY_CLASSES =
  "group flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-control px-1 py-1 text-center " +
  "text-small leading-tight text-text-muted aria-[current=page]:font-semibold aria-[current=page]:text-primary-text";

/**
 * Professionnel connecté, pour le bas du menu : même lecture que la garde de la page et le thème de la mise en
 * page (`cache` de React), donc sans requête de plus.
 */
async function readOwner(): Promise<{ displayName: string } | null> {
  const user = await getSessionUser();
  return user ? getProfessionalOfUser(user.id) : null;
}

/**
 * Cadre des écrans de l'espace du professionnel, une fois la mise en route finie : partagé par l'agenda (groupe
 * `(menu)`) et par P4 « Votre lien » (ticket 011), qui vit hors du groupe pour garder son adresse `/pro/lien`.
 *
 * Menu du professionnel (ticket 016-a, CA11 ; maquette P5, partie 2.7) : Agenda, Clients (ticket 019), Votre lien,
 * Réglages (ticket 020) ; sur le côté sur ordinateur, en bas sur téléphone (après le contenu
 * dans l'ordre de lecture), « Menu » en haut sur très petit écran. Le logo de Rendo ramène à l'agenda (ticket 011-b,
 * CA6 : le site ajouté à l'écran d'accueil d'un iPhone n'a pas de bouton « retour »).
 *
 * Bas du menu de côté (ticket 020, décision 50) : les initiales et le nom du professionnel. « Se déconnecter »
 * n'est plus que dans les Réglages. Le nom et les initiales forment un lien vers « Votre compte » (P11, ticket 034),
 * lu « {nom}, votre compte » (`proNav.accountLabel`).
 */
export async function ProMenuFrame({
  current,
  children,
  secondary,
}: {
  current: ProMenuEntry;
  children: ReactNode;
  secondary?: SecondaryScreen;
}) {
  const [t, tNav, tProduct, requestLocale, owner] = await Promise.all([
    getTranslations("proSpace"),
    getTranslations("proNav"),
    getTranslations("product"),
    getLocale(),
    readOwner(),
  ]);
  const locale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
  const items: MenuItem[] = [
    { key: "agenda", href: PRO_HOME_PATH, label: tNav("agenda"), Icon: CalendarIcon },
    { key: "clients", href: PRO_CLIENTS_PATH, label: tNav("clients"), Icon: PersonIcon },
    { key: "link", href: PRO_LINK_PATH, label: tNav("link"), Icon: LinkIcon },
    { key: "settings", href: PRO_SETTINGS_PATH, label: tNav("settings"), Icon: SettingsIcon },
  ];
  // Nom lu du lien vers « Votre compte », coupé autour du nom (affiché seul).
  const accountLabel = owner
    ? splitAroundLink(tNav("accountLabel", { name: owner.displayName }), owner.displayName)
    : null;
  const currentOf = (item: MenuItem) => (item.key === current ? ("page" as const) : undefined);

  return (
    <div className="@container/frame flex flex-1 flex-col">
      <div className="flex flex-1 flex-col @min-[56em]/frame:grid @min-[56em]/frame:grid-cols-[14.5rem_minmax(0,1fr)]">
        {secondary ? (
          <header className="flex items-center gap-1 border-b border-border bg-surface px-1 py-1 @min-[56em]/frame:hidden">
            <ProgressLink
              href={secondary.backHref}
              aria-label={secondary.backLabel}
              className="inline-grid size-12 flex-none place-items-center rounded-button text-text"
            >
              <BackIcon className="rtl:-scale-x-100" />
            </ProgressLink>
            <p className="font-heading text-subtitle leading-tight font-semibold @max-[21em]/frame:hidden">
              {secondary.title}
            </p>
          </header>
        ) : null}
        <header
          className={`${secondary ? "hidden @min-[56em]/frame:flex" : "flex"} relative flex-wrap items-center justify-between gap-x-3 border-b border-border bg-surface px-4 py-2 @min-[56em]/frame:sticky @min-[56em]/frame:top-0 @min-[56em]/frame:h-dvh @min-[56em]/frame:flex-col @min-[56em]/frame:flex-nowrap @min-[56em]/frame:items-stretch @min-[56em]/frame:justify-start @min-[56em]/frame:gap-1 @min-[56em]/frame:border-e @min-[56em]/frame:border-b-0 @min-[56em]/frame:bg-nav-bg @min-[56em]/frame:px-3 @min-[56em]/frame:py-5`}
        >
          {/*
            Logo de Rendo, dans ses propres couleurs sur le fond du thème (logo.md, « Dans l'espace du professionnel »,
            BUG-005), visible sur téléphone comme sur ordinateur. Nom accessible « Rendo, votre agenda » : il commence
            par le texte visible.
          */}
          <ProgressLink
            href={PRO_HOME_PATH}
            aria-label={t("homeLink")}
            className="inline-flex min-h-12 items-center px-1 text-subtitle @min-[56em]/frame:px-2.5 @min-[56em]/frame:pb-4"
          >
            <ProductLogo name={tProduct("name")} locale={locale} />
          </ProgressLink>
          <nav aria-label={tNav("label")} className="hidden @min-[56em]/frame:block">
            <ul className="flex flex-col gap-1">
              {items.map((item) => (
                <li key={item.key}>
                  <ProgressLink
                    href={item.href}
                    aria-current={currentOf(item)}
                    className={SIDE_ENTRY_CLASSES}
                    style={
                      item.key === current ? { borderInlineStartWidth: "var(--nav-active-mark)" } : undefined
                    }
                  >
                    <item.Icon />
                    {item.label}
                  </ProgressLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 @min-[56em]/frame:mt-auto @min-[56em]/frame:border-t @min-[56em]/frame:border-border @min-[56em]/frame:pt-3">
            <CompactMenu label={tNav("menu")} className="@min-[21em]/frame:hidden">
              <nav aria-label={tNav("label")}>
                <ul className="flex flex-col gap-1">
                  {items.map((item) => (
                    <li key={item.key}>
                      <ProgressLink
                        href={item.href}
                        aria-current={currentOf(item)}
                        className={SIDE_ENTRY_CLASSES}
                      >
                        <item.Icon />
                        {item.label}
                      </ProgressLink>
                    </li>
                  ))}
                </ul>
              </nav>
            </CompactMenu>
            {owner && accountLabel ? (
              <ProgressLink
                href={PRO_ACCOUNT_PATH}
                className="hidden min-h-14 min-w-0 items-center gap-2.5 rounded-slot px-2.5 text-message text-text hover:bg-primary-soft @min-[56em]/frame:flex"
              >
                <span
                  aria-hidden="true"
                  dir="auto"
                  className="grid size-[2.25em] shrink-0 place-items-center rounded-avatar bg-avatar-bg text-small font-semibold text-avatar-text"
                >
                  {initialsOf(owner.displayName)}
                </span>
                {/* Lu « {nom}, votre compte » : le nom visible, le reste pour le lecteur d'écran seulement (le nom
                    lu commence par le texte visible). */}
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  {accountLabel.before ? <span className="sr-only">{accountLabel.before}</span> : null}
                  <bdi dir="auto">{accountLabel.link}</bdi>
                  {accountLabel.after ? <span className="sr-only">{accountLabel.after}</span> : null}
                </span>
              </ProgressLink>
            ) : null}
          </div>
        </header>
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </div>
      {secondary ? null : (
        <nav
          aria-label={tNav("label")}
          className="sticky bottom-0 z-10 hidden border-t border-border bg-surface px-1 pt-1 pb-2 @min-[21em]/frame:block @min-[56em]/frame:hidden"
        >
          <TabBarHeight />
          <ul className="grid auto-cols-fr grid-flow-col">
            {items.map((item) => (
              <li key={item.key} className="flex">
                <ProgressLink
                  href={item.href}
                  aria-current={currentOf(item)}
                  className={`${TAB_ENTRY_CLASSES} flex-1`}
                >
                  <span className="grid h-[1.9em] w-14 place-items-center rounded-full group-aria-[current=page]:bg-primary-soft">
                    <item.Icon />
                  </span>
                  {item.label}
                </ProgressLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
