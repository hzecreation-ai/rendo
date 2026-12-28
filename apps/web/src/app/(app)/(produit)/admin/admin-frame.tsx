import type { ReactNode } from "react";
import { ADMIN_HOME_PATH, ADMIN_JOURNAL_PATH } from "../../../../admin/admin-address";
import { ADMIN_TEXTS } from "../../../../admin/admin-texts";
import { ProductLogo } from "../../../../components/product-logo";
import { SignOutButton } from "../../pro/(espace)/sign-out-button";

/** Entrée du menu ouverte ; la fiche d'un professionnel (A3) est dans « Professionnels ». */
type AdminSection = "list" | "journal";

const MENU: readonly { section: AdminSection; href: string; label: string }[] = [
  { section: "list", href: ADMIN_HOME_PATH, label: ADMIN_TEXTS.list.title },
  { section: "journal", href: ADMIN_JOURNAL_PATH, label: ADMIN_TEXTS.journal.title },
];

const LOGO_CLASSES = "inline-flex min-h-12 items-center text-[1.125rem] no-underline";

/**
 * En-tête et cadre de l'administration (maquette `a1-a4-administration.html`) : ni langue ni thème. Sans `current` (écran
 * A1) : pas de menu tant que le code n'est pas vérifié. `isNarrow` : écran d'une action de la fiche (ticket 059-m).
 */
export function AdminFrame({
  current,
  isNarrow = false,
  children,
}: {
  current?: AdminSection;
  isNarrow?: boolean;
  children: ReactNode;
}) {
  const { shared } = ADMIN_TEXTS;
  const logo = <ProductLogo name={shared.productName} locale="fr" />;
  return (
    <div className="@container/admin flex flex-1 flex-col">
      {/* Un mot plus large que l'écran (police agrandie, police large du téléphone) se coupe au lieu d'élargir la page. */}
      <header className="flex flex-wrap items-center justify-between gap-x-4 border-b border-border bg-surface px-4 py-1.5 [overflow-wrap:anywhere] @min-[48em]/admin:px-10 @min-[48em]/admin:py-2">
        {current ? (
          <>
            <a href={ADMIN_HOME_PATH} className={LOGO_CLASSES}>
              {logo}
            </a>
            <nav
              aria-label={shared.menuLabel}
              className="order-last basis-full pb-1 @min-[48em]/admin:order-none @min-[48em]/admin:me-auto @min-[48em]/admin:basis-auto @min-[48em]/admin:pb-0"
            >
              <ul className="flex flex-wrap gap-1">
                {MENU.map(({ section, href, label }) => (
                  <li key={section} className="max-w-full">
                    <a
                      href={href}
                      aria-current={current === section ? "page" : undefined}
                      className="inline-flex min-h-12 max-w-full items-center rounded-slot px-[min(1rem,5cqi)] text-text no-underline aria-[current=page]:bg-primary-soft aria-[current=page]:font-semibold aria-[current=page]:text-primary-text aria-[current=page]:shadow-[inset_0_0_0_2px_var(--color-primary-text)]"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </>
        ) : (
          <span className={LOGO_CLASSES}>{logo}</span>
        )}
        <SignOutButton label={shared.signOut} />
      </header>
      <main
        className={`mx-auto flex w-full flex-1 flex-col gap-5 px-4 pt-4 pb-6 [overflow-wrap:anywhere] @min-[48em]/admin:px-10 @min-[48em]/admin:pt-7 @min-[48em]/admin:pb-12 ${current && !isNarrow ? "max-w-[68.75rem]" : "max-w-[40rem]"}`}
      >
        {children}
      </main>
    </div>
  );
}
