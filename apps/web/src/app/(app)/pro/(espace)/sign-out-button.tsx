import { signOutAction } from "./actions";

/** Lien « Se déconnecter » de l'espace du professionnel (provisoire : il rejoint les Réglages au ticket 020). */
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
