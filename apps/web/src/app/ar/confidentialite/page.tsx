import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import { FROM_SETTINGS_PARAM, isOpenedFromSettings } from "../../../privacy/privacy-links";
import { PrivacyPage, privacyMetadata } from "../../../privacy/privacy-page";

/** Page publique « Confidentialité », `/ar/confidentialite`, en arabe (ticket 037). */
export function generateMetadata(): Promise<Metadata> {
  return privacyMetadata("ar");
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Rendue à chaque requête : nom du responsable, adresse de contact et récépissé lus au moment de la requête.
  await connection();
  setRequestLocale("ar");
  const query = await searchParams;
  return <PrivacyPage locale="ar" isFromSettings={isOpenedFromSettings(query[FROM_SETTINGS_PARAM])} />;
}
