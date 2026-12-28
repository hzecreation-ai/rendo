import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { TERMS_ORIGIN_PARAM, areTermsPublished, isOpenedFromSubscription } from "../../../terms/terms-links";
import { TermsPage, termsMetadata } from "../../../terms/terms-page";

/** Page publique « Conditions de l'abonnement », `/ar/conditions`, en arabe (ticket 059-p). */
export async function generateMetadata(): Promise<Metadata> {
  await connection();
  return termsMetadata("ar");
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Rendue à chaque requête : réglages de l'abonnement, nom du vendeur et contact lus au moment de la requête.
  await connection();
  setRequestLocale("ar");
  if (!areTermsPublished()) notFound();
  const query = await searchParams;
  return <TermsPage locale="ar" isFromSubscription={isOpenedFromSubscription(query[TERMS_ORIGIN_PARAM])} />;
}
