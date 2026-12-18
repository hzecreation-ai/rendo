import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import {
  AccountDeletionPage,
  accountDeletionMetadata,
} from "../../../account-deletion/account-deletion-page";

/** Page publique « Supprimer votre compte », `/ar/suppression-compte`, en arabe (ticket 036, CA6). */
export function generateMetadata(): Promise<Metadata> {
  return accountDeletionMetadata("ar");
}

export default async function Page() {
  // Rendue à chaque requête : adresse de contact et interrupteur des messages lus au moment de la requête.
  await connection();
  setRequestLocale("ar");
  return <AccountDeletionPage locale="ar" />;
}
