import { forClientAccount, getDb } from "@rdv/db";
import { CLIENT_PHONE_INITIAL_VALUE } from "@rdv/domain";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { type WhatsAppCodeLabels, WhatsAppCodeForm } from "../../../../../auth-code/whatsapp-code-form";
import { CLIENT_HOME_PATH } from "../../../../../auth/paths";
import { CLIENT_ADD_PHONE_PATH } from "../../../../../client-account/client-account-paths";
import { BackIcon } from "../../../../../components/ui/icons";
import { ProgressLink } from "../../../../../navigation/progress-link";
import { requireClientAccountUser } from "../../../../../server/client-account-guard";
import { isClientAccountVisible } from "../../../../../server/feature-flags";
import { addClientPhoneAction, addClientPhoneDeliveryAction } from "./actions";

/** Repère remplacé par le numéro dans la phrase « Nous avons envoyé un code … au {phone}. ». */
const PHONE_MARKER = "\u0000phone\u0000";

export async function generateMetadata(): Promise<Metadata> {
  if (!isClientAccountVisible()) return {};
  const t = await getTranslations("clientAccount.addPhone");
  return { title: t("pageTitle"), robots: { index: false, follow: false } };
}

/**
 * Sous-écran « Ajouter votre numéro WhatsApp » de C7 (ticket 027-d, CA5 ; maquette `c7-mes-rendez-vous.md`, partie 2.3
 * et états 2a à 2d). Identité du produit (mise en page `(produit)`). Deux temps, comme C6 : le numéro (« +212 »
 * modifiable, règle du client, ticket 015), puis le code reçu sur WhatsApp. Le titre de la barre reste le `h1` ; le
 * second temps a son sous-titre commun (`authCode.confirmPhoneTitle`). Un compte qui a déjà un numéro prouvé n'a rien
 * à faire ici : retour à C7 (changer de numéro est hors V1 pour le client, ADR 005).
 *
 * Pas d'autre moyen proposé ici (décision du PO du 2026-12-19) : « pas de WhatsApp » et « envoi suspendu » ont leurs
 * textes sans e-mail (`noWhatsAppNoAlt`, `codesPaused`).
 */
export default async function AddClientPhonePage() {
  const user = await requireClientAccountUser(CLIENT_ADD_PHONE_PATH);
  const account = await forClientAccount(getDb(), user.id).getAccountSummary();
  if (account.provenPhoneE164) redirect(CLIENT_HOME_PATH);

  const [t, tCode, tCommon, tBooking, tAccount] = await Promise.all([
    getTranslations("clientAccount"),
    getTranslations("authCode"),
    getTranslations("common"),
    getTranslations("booking"),
    getTranslations("proAccount"),
  ]);
  const [sentToBefore = "", sentToAfter = ""] = tCode("sentToPhone", { phone: PHONE_MARKER }).split(
    PHONE_MARKER,
  );

  const labels: WhatsAppCodeLabels = {
    phoneLabel: tCode("phoneLabel"),
    phoneHint: t("addPhone.hint"),
    send: tCode("sendWhatsApp"),
    sending: tCode("sending"),
    codeTitle: tCode("confirmPhoneTitle"),
    sentToBefore,
    sentToAfter,
    codeHint: tCode("hintWhatsApp"),
    codeLabel: tCode("label"),
    submit: tCode("submit"),
    signingIn: tCode("checking"),
    resend: tCode("resend"),
    resent: tCode("resent"),
    changePhone: tCode("changePhone"),
    offline: tCommon("offline"),
    errors: {
      emptyPhone: tCode("error.emptyPhone"),
      invalidPhone: tBooking("error.invalidPhone"),
      // Ticket 027-g, CA9 : sur ce sous-écran seulement, le message qui dit de revenir par WhatsApp (P2 et P9 gardent
      // `authCode.error.phoneTaken`).
      phoneTaken: t("error.phoneHasAccount"),
      emptyCode: tCode("error.emptyCode"),
      wrongCode: tCode("error.wrongCode"),
      expiredCode: tCode("error.expiredCode"),
      tooManyAttempts: tCode("error.tooManyAttempts"),
      tooManyRequests: tCode("error.tooManyRequests"),
      sendFailed: tCode("error.sendFailed"),
      noWhatsApp: tCode("error.noWhatsAppNoAlt"),
      codesPaused: tCode("error.codesPaused"),
      generic: tCommon("error.generic"),
      deletionInProgress: tAccount("deletionInProgress"),
    },
  };

  return (
    <div className="@container/c7 flex flex-1 flex-col">
      <header className="flex flex-wrap items-center gap-x-1 border-b border-border bg-surface px-1 py-1 min-[56em]:px-6">
        <ProgressLink
          href={CLIENT_HOME_PATH}
          aria-label={t("backLabel")}
          className="inline-grid size-12 flex-none place-items-center rounded-button text-text"
        >
          <BackIcon className="rtl:-scale-x-100" />
        </ProgressLink>
        <h1 className="min-w-0 flex-1 px-1 py-2 font-heading text-subtitle leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere]">
          {t("addPhone.title")}
        </h1>
      </header>
      <main className="flex flex-1 flex-col bg-surface min-[36em]:items-center min-[36em]:bg-transparent min-[36em]:px-5 min-[36em]:pt-8 min-[36em]:pb-12">
        <div className="flex w-full flex-col gap-5 px-[min(1.25rem,20px)] pt-6 pb-8 [overflow-wrap:anywhere] min-[36em]:max-w-[30rem] min-[36em]:rounded-card min-[36em]:border min-[36em]:border-border min-[36em]:bg-surface min-[36em]:px-8 min-[36em]:pt-8 min-[36em]:shadow-card">
          <WhatsAppCodeForm
            action={addClientPhoneAction}
            checkDelivery={addClientPhoneDeliveryAction}
            labels={labels}
            idPrefix="c7-add-phone"
            initialPhone={CLIENT_PHONE_INITIAL_VALUE}
            codeTitleLevel={2}
            phoneStepHeading={<p className="text-text-muted">{t("addPhone.intro")}</p>}
            codeStepFooter={
              <p className="px-1 pt-2 text-small text-text-muted">{tCode("notReceivedCheckPhone")}</p>
            }
          />
        </div>
      </main>
    </div>
  );
}
