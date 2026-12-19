import { forClientAccount, getDb } from "@rdv/db";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { CLIENT_HOME_PATH } from "../../../../../auth/paths";
import { type AddEmailLabels, AddEmailForm } from "../../../../../client-account/add-email-form";
import { CLIENT_ADD_EMAIL_PATH } from "../../../../../client-account/add-email-paths";
import { BackIcon } from "../../../../../components/ui/icons";
import { ProgressLink } from "../../../../../navigation/progress-link";
import { requireClientAccountUser } from "../../../../../server/client-account-guard";
import { isClientAccountVisible } from "../../../../../server/feature-flags";
import { addEmailAction } from "./actions";

/** Repère remplacé par l'adresse dans la phrase « Nous avons envoyé un code à 6 chiffres à {email}. ». */
const EMAIL_MARKER = "\u0000email\u0000";

export async function generateMetadata(): Promise<Metadata> {
  if (!isClientAccountVisible()) return {};
  const t = await getTranslations("clientAccount.addEmail");
  return { title: t("pageTitle"), robots: { index: false, follow: false } };
}

/**
 * Sous-écran « Ajouter votre adresse e-mail » de C7 (ticket 027-e ; maquette `c7-mes-rendez-vous.md`, partie 2.4,
 * planches 3a à 3d) : facultatif, pour se connecter aussi par e-mail (décision 34). Identité du produit (mise en page
 * `(produit)`). Barre du haut : flèche « Retour à mes rendez-vous » et titre. Caché tant que `CLIENT_ACCOUNT_VISIBLE`
 * est éteint ; sans session : C6, puis retour ici ; compte qui a déjà une adresse prouvée : C7 (la changer est hors
 * de la première version).
 */
export default async function AddEmailPage() {
  const user = await requireClientAccountUser(CLIENT_ADD_EMAIL_PATH);
  const account = await forClientAccount(getDb(), user.id).getAccountSummary();
  if (account.provenEmail) redirect(CLIENT_HOME_PATH);

  const [t, tCode, tCommon, tAppointments] = await Promise.all([
    getTranslations("clientAccount.addEmail"),
    getTranslations("authCode"),
    getTranslations("common"),
    getTranslations("clientAppointments"),
  ]);
  const [sentToBefore = "", sentToAfter = ""] = tCode("sentToEmail", { email: EMAIL_MARKER }).split(
    EMAIL_MARKER,
  );

  const labels: AddEmailLabels = {
    intro: t("intro"),
    emailLabel: tCode("emailLabel"),
    send: tCode("sendEmail"),
    sending: tCode("sending"),
    codeTitle: tCode("confirmEmailTitle"),
    sentToBefore,
    sentToAfter,
    codeHint: tCode("hintEmail"),
    codeLabel: tCode("label"),
    submit: tCode("submit"),
    checking: tCode("checking"),
    resend: tCode("resend"),
    resent: tCode("resent"),
    changeEmail: tCode("changeEmail"),
    offline: tCommon("offline"),
    errors: {
      emptyEmail: tCode("error.emptyEmail"),
      invalidEmail: tCode("error.invalidEmail"),
      emailTaken: tCode("error.emailTaken"),
      emptyCode: tCode("error.emptyCode"),
      wrongCode: tCode("error.wrongCode"),
      expiredCode: tCode("error.expiredCode"),
      tooManyAttempts: tCode("error.tooManyAttempts"),
      tooManyRequests: tCode("error.tooManyRequests"),
      sendFailed: tCode("error.sendFailed"),
      generic: tCommon("error.generic"),
    },
  };

  return (
    <div className="flex flex-1 flex-col bg-surface">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex min-h-14 w-full max-w-[30rem] items-center gap-1 px-2 py-1 min-[36em]:px-0">
          <ProgressLink
            href={CLIENT_HOME_PATH}
            aria-label={tAppointments("backLabel")}
            className="grid size-12 shrink-0 place-items-center rounded-full text-text hover:bg-primary-soft"
          >
            <BackIcon className="rtl:-scale-x-100" />
          </ProgressLink>
          <h1 className="min-w-0 flex-1 font-heading text-[1.25rem] leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere]">
            {t("title")}
          </h1>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[30rem] flex-1 flex-col px-5 pt-6 pb-8 [overflow-wrap:anywhere] min-[36em]:px-0">
        <AddEmailForm action={addEmailAction} labels={labels} />
      </main>
    </div>
  );
}
