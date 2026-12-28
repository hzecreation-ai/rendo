import type { AdminProfessionalRecord } from "@rdv/db";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { adminRecordPath } from "../../../../../../admin/admin-address";
import { ADMIN_TITLE_CLASSES, BackLink, LoadError } from "../../../../../../admin/admin-parts";
import { ADMIN_TEXTS } from "../../../../../../admin/admin-texts";
import { AdminFrame } from "../../admin-frame";

/** Titre de l'onglet d'une action (ticket 059-n). La page a déjà passé la garde. */
export function actionMetadata(record: AdminProfessionalRecord | null | "FAILED", title: string): Metadata {
  if (record === null) notFound();
  const { pageTitle } = ADMIN_TEXTS;
  return {
    title: record === "FAILED" ? pageTitle.list : pageTitle.action(title, record.displayName),
    robots: { index: false, follow: false },
  };
}

/** Cadre d'une action (ticket 059-n) : retour à la fiche, titre, formulaire. Lecture impossible : « Réessayer ». */
export function ActionScreen({
  id,
  record,
  title,
  path,
  children,
}: {
  id: string;
  record: AdminProfessionalRecord | "FAILED";
  title: string;
  path: string;
  children: ReactNode;
}) {
  return (
    <AdminFrame current="list" isNarrow>
      <BackLink href={adminRecordPath(id)}>
        {record === "FAILED" ? ADMIN_TEXTS.list.title : <bdi dir="auto">{record.displayName}</bdi>}
      </BackLink>
      <h1 className={ADMIN_TITLE_CLASSES}>{title}</h1>
      {record === "FAILED" ? <LoadError href={path} /> : children}
    </AdminFrame>
  );
}
