import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requireSessionUser } from "../../../../../auth/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proSpace.profile");
  return { title: `${t("title")} · Rendo` };
}

/** « Votre profil » (P2), écran provisoire du ticket 008 : remplacé au ticket 009. */
export default async function ProProfilePage() {
  await requireSessionUser();
  const t = await getTranslations("proSpace.profile");
  return (
    <>
      <h1 className="font-heading text-title leading-tight font-semibold md:text-title-lg">{t("title")}</h1>
      <p className="text-text-muted">{t("placeholder")}</p>
    </>
  );
}
