import { forProfessional, getDb } from "@rdv/db";
import type { Metadata } from "next";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { BACK_FROM_SLOTS_PARAM, BACK_FROM_SLOTS_VALUE } from "../../../../../auth/back-from-slots";
import { PRO_HOME_PATH, PRO_LINK_PATH, PRO_SLOTS_PATH } from "../../../../../auth/paths";
import { Button } from "../../../../../components/ui/button";
import { CheckIcon, NextIcon } from "../../../../../components/ui/icons";
import { Message } from "../../../../../components/ui/message";
import { bookingLinkOf } from "../../../../../pro-link/booking-link";
import { siteOrigin } from "../../../../../seo/site";
import { requireReadyPro } from "../../../../../server/pro-guard";
import { ProMenuFrame } from "../menu-frame";
import { SETUP_STEP_COUNT, SetupHeader } from "../setup-header";
import { LinkShare } from "./link-share";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proLink");
  return { title: `${t("title")} · Rendo` };
}

const TITLE_ID = "pro-link-title";

const TITLE_CLASSES =
  "font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere] " +
  "focus:outline-none focus-visible:outline-2 min-[56em]:text-title-lg";

const TEXT_LINK_CLASSES =
  "inline-flex min-h-12 items-center gap-1.5 px-1 font-semibold text-primary-text underline underline-offset-[3px]";

/** Ce que l'écran lit dans la base : le lien du professionnel et s'il a au moins une plage horaire. */
async function readLinkScreen(): Promise<{ slug: string; hasSlots: boolean } | null> {
  try {
    const { professional } = await requireReadyPro();
    const slots = await forProfessional(getDb(), professional.id).listWeeklyAvailabilities();
    return { slug: professional.slug, hasSlots: slots.length > 0 };
  } catch (error) {
    // Redirections de la garde (P1, P2) : laissées à Next.js. Le reste : état « n'a pas pu s'afficher ».
    unstable_rethrow(error);
    console.error("Écran P4 : lecture du lien impossible", { name: (error as Error | null)?.name });
    return null;
  }
}

/**
 * Écran P4 « Votre lien » (ticket 011 ; maquette `p4-votre-lien.md`) : le lien de réservation, « Partager sur
 * WhatsApp » (action principale) et « Copier le lien ». Deux situations, une seule adresse :
 * - premier passage (`?depuis=creneaux`, après « Enregistrer » de P3) : étape 3 sur 3, coche, « Votre lien est
 *   prêt », focus sur le titre, « Aller à votre agenda » ;
 * - ensuite (menu de l'espace) : titre « Votre lien », sans coche ni lien vers l'agenda.
 * Le lien est construit à partir de l'adresse du site lue dans l'environnement (CA3). Aucune mention de fuseau.
 */
export default async function ProLinkPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const isFirstVisit = (await searchParams)[BACK_FROM_SLOTS_PARAM] === BACK_FROM_SLOTS_VALUE;
  const [screen, t, tSetup, tCommon, tSpace] = await Promise.all([
    readLinkScreen(),
    getTranslations("proLink"),
    getTranslations("proSetup"),
    getTranslations("common"),
    getTranslations("proSpace"),
  ]);
  // Adresse publique du site (variable d'environnement, jamais en dur) suivie du lien du professionnel.
  const link = screen ? bookingLinkOf(siteOrigin(process.env), screen.slug) : "";
  const title = isFirstVisit ? t("titleReady") : t("title");

  const top = (
    <>
      {isFirstVisit ? (
        <span
          aria-hidden="true"
          className="grid size-12 shrink-0 place-items-center rounded-full bg-success-bg text-success"
        >
          <CheckIcon className="size-[1.75em]!" strokeWidth={2} />
        </span>
      ) : null}
      <div className="flex flex-col gap-2">
        <h1 id={TITLE_ID} tabIndex={-1} className={TITLE_CLASSES}>
          {title}
        </h1>
        {screen ? <p className="text-text-muted">{t("intro")}</p> : null}
      </div>
    </>
  );

  const content = screen ? (
    <LinkShare
      labels={{
        linkLabel: t("linkLabel"),
        shareWhatsApp: t("shareWhatsApp"),
        shareWhatsAppHint: t("shareWhatsAppHint"),
        copy: t("copy"),
        copied: t("copied"),
        copyFailed: t("copyFailed"),
        preparedMessage: t("preparedMessage"),
        shareOther: t("shareOther"),
        offline: tCommon("offline"),
      }}
      link={link}
      shareMessage={t("shareMessage", { link })}
      titleId={TITLE_ID}
      isFocusOnArrival={isFirstVisit}
      top={top}
      notice={
        screen.hasSlots ? null : (
          <Message variant="info">
            <p>{t("noSlots")}</p>
            <Link href={PRO_SLOTS_PATH} className={`${TEXT_LINK_CLASSES} -ms-1`}>
              {t("addSlots")}
            </Link>
          </Message>
        )
      }
      bottom={
        <>
          <p className="text-message text-text-muted">{t("tip")}</p>
          {isFirstVisit ? (
            <div className="border-t border-border pt-2">
              <Link href={PRO_HOME_PATH} className={TEXT_LINK_CLASSES}>
                {t("goToAgenda")}
                <NextIcon className="rtl:-scale-x-100" />
              </Link>
            </div>
          ) : null}
        </>
      }
    />
  ) : (
    // Le lien n'a pas pu être lu : « Réessayer » devient l'action principale, sans bouton de partage. Un simple
    // formulaire qui recharge l'écran : il marche aussi sans JavaScript.
    <main className="flex w-full flex-1 flex-col gap-5 px-4 pt-4 pb-6 min-[56em]:mx-auto min-[56em]:max-w-[40rem] min-[56em]:px-10 min-[56em]:pt-10">
      {top}
      <Message variant="error">{t("loadFailed")}</Message>
      <form method="get" action={PRO_LINK_PATH}>
        {isFirstVisit ? (
          <input type="hidden" name={BACK_FROM_SLOTS_PARAM} value={BACK_FROM_SLOTS_VALUE} />
        ) : null}
        <Button type="submit">{tCommon("retry")}</Button>
      </form>
    </main>
  );

  return isFirstVisit ? (
    <>
      <SetupHeader
        current={3}
        stepLabel={tSetup("step", { current: 3, total: SETUP_STEP_COUNT, name: tSetup("stepName.link") })}
        signOutLabel={tSpace("signOut")}
      />
      {content}
    </>
  ) : (
    <ProMenuFrame>{content}</ProMenuFrame>
  );
}
