import { type AdminProfessionalRow, forAdmin, getDb } from "@rdv/db";
import type { SubscriptionSettings } from "@rdv/domain";
import type { Metadata } from "next";
import { ADMIN_HOME_PATH } from "../../../../admin/admin-address";
import { ADMIN_TEXTS } from "../../../../admin/admin-texts";
import { ProfessionalList } from "../../../../admin/professional-list";
import {
  type OpeningView,
  toOpeningView,
  toProfessionalListItem,
} from "../../../../admin/professional-list-view";
import { describeAuthError } from "../../../../auth/auth-journal";
import { buttonClassName } from "../../../../components/ui/button";
import { Message } from "../../../../components/ui/message";
import { requireAdmin } from "../../../../server/admin-guard";
import { readSubscriptionConfig } from "../../../../server/subscription-config";
import { AdminFrame } from "./admin-frame";

export async function generateMetadata(): Promise<Metadata> {
  await requireAdmin("READ");
  return { title: ADMIN_TEXTS.pageTitle.list, robots: { index: false, follow: false } };
}

/** Lecture de la liste ; `null` si elle a échoué (état « erreur »). */
async function readProfessionals(
  opening: SubscriptionSettings,
  now: Date,
): Promise<AdminProfessionalRow[] | null> {
  try {
    return await forAdmin(getDb()).listProfessionals({ opening, now });
  } catch (error) {
    console.error("Administration : liste illisible.", describeAuthError([error]));
    return null;
  }
}

/**
 * Écran A2 « Professionnels » (ticket 059-k ; maquette validée le 2026-12-28, décision 58) : l'ouverture de l'abonnement
 * et les prix lus en tête, puis tous les professionnels, ceux à relancer d'abord. Lecture seule. Page rendue à chaque
 * demande, donc `private, no-store` (vérifié par `administration.spec.ts`).
 */
export default async function AdminListPage() {
  await requireAdmin("READ");
  const now = new Date();
  const settings = readSubscriptionConfig(process.env, now);
  const professionals = await readProfessionals(settings, now);
  const { shared, list } = ADMIN_TEXTS;
  return (
    <AdminFrame current="list">
      <h1 className="font-heading text-title leading-tight font-semibold @min-[48em]/admin:text-title-lg">
        {list.title}
      </h1>
      <OpeningSummary
        view={toOpeningView(settings, professionals?.map(({ status }) => status.state) ?? null)}
      />
      {professionals === null ? (
        <>
          <Message variant="error">{shared.genericError}</Message>
          <a href={ADMIN_HOME_PATH} className={`${buttonClassName({ variant: "secondary" })} self-start`}>
            {shared.retry}
          </a>
        </>
      ) : professionals.length === 0 ? (
        <p className="rounded-card border border-border bg-surface p-5 shadow-card">{list.empty}</p>
      ) : (
        <ProfessionalList
          items={professionals.map(toProfessionalListItem)}
          texts={{ title: list.title, search: list.search, noResult: list.noResult, offline: shared.offline }}
        />
      )}
    </AdminFrame>
  );
}

function OpeningSummary({ view }: { view: OpeningView }) {
  const lines = view.lines.map((line) => <p key={line}>{line}</p>);
  return (
    <>
      {view.isOpen ? (
        <div className="-mt-4 text-text-muted">{lines}</div>
      ) : (
        <Message variant="info">{lines}</Message>
      )}
      {view.suspendedText === null ? null : (
        <Message variant="info">
          <p>{view.suspendedText}</p>
        </Message>
      )}
      <section aria-labelledby="admin-prices" className="flex flex-col gap-0.5">
        <h2 id="admin-prices" className="font-semibold">
          {ADMIN_TEXTS.opening.prices.title}
        </h2>
        {view.priceLines.map((line) => (
          <p key={line} className="tabular-nums">
            {line}
          </p>
        ))}
      </section>
    </>
  );
}
