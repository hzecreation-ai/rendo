import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getVisibleProfessionalOfSlug } from "../../../server/request-professional";

async function professionalOf(params: Promise<{ slug: string }>) {
  const professional = await getVisibleProfessionalOfSlug((await params).slug);
  // Lien inconnu ou suppression en cours : « introuvable », titre de l'onglet compris (`generateMetadata` est
  // calculé à part de la mise en page). Relu sans nouvelle requête.
  if (!professional) notFound();
  return professional;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  return { title: (await professionalOf(params)).displayName };
}

/**
 * Page du lien (C1), écran provisoire du ticket 032-b : remplacé au ticket 014 (« choisir un créneau »). Il ne
 * montre que le nom et le métier du professionnel, dans son thème, pour que la page existe et que le thème et la
 * page « introuvable » puissent être vérifiés. Aucun texte de l'interface.
 */
export default async function BookingLinkPage({ params }: { params: Promise<{ slug: string }> }) {
  const professional = await professionalOf(params);
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-2 px-4 py-6 md:px-8 md:py-10">
      <h1 className="font-heading text-title leading-tight font-semibold [overflow-wrap:anywhere] md:text-title-lg">
        <bdi>{professional.displayName}</bdi>
      </h1>
      {/* Métier facultatif : vide, seul le nom s'affiche (ticket 009, décision du PO du 2026-12-14). */}
      {professional.profession ? (
        <p className="text-text-muted [overflow-wrap:anywhere]">
          <bdi>{professional.profession}</bdi>
        </p>
      ) : null}
    </main>
  );
}
