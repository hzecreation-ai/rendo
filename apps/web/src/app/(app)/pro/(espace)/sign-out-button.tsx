import { signOutAction } from "./actions";

/**
 * Lien « Se déconnecter » du bandeau de la mise en route (P2, P3 au premier passage) : sans lui, on ne pourrait pas
 * changer de compte avant d'avoir fini. Une fois la mise en route finie, « Se déconnecter » n'est plus que dans les
 * Réglages (ticket 020, décision 50).
 */
export function SignOutButton({ label }: { label: string }) {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className="inline-flex min-h-12 cursor-pointer items-center px-1 font-semibold text-primary-text underline underline-offset-[3px]"
      >
        {label}
      </button>
    </form>
  );
}
