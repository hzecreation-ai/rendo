import { getTranslations } from "next-intl/server";
import { MailIcon, NextIcon } from "../components/ui/icons";
import { ProgressLink } from "../navigation/progress-link";
import { CLIENT_ADD_EMAIL_PATH, isEmailAddedNotice } from "./add-email-paths";
import { EmailAddedNotice } from "./email-added-notice";

/**
 * Parties de C7 propres au ticket 027-e, branchées par la page C7 à deux places : le message vert au retour du
 * sous-écran, et la ligne « Ajouter mon adresse e-mail » du groupe « Votre compte ».
 */

/**
 * Message « Votre adresse e-mail est ajoutée… » (`?fait=adresse`), seulement si le compte a bien une adresse
 * prouvée : une adresse tapée à la main ne fait rien dire de faux.
 */
export async function EmailAddedBanner({
  query,
  hasProvenEmail,
}: {
  query: Record<string, string | string[] | undefined>;
  hasProvenEmail: boolean;
}) {
  if (!hasProvenEmail || !isEmailAddedNotice(query)) return null;
  const t = await getTranslations("clientAccount");
  return <EmailAddedNotice text={t("emailAdded")} />;
}

/*
 * Mêmes mesures que les lignes du groupe « Votre compte » de C7 (icône | texte), plus le chevron à la fin ; sous
 * 20 em (police à 200 %), une colonne sans icône ni chevron (maquette, partie 7).
 */
const ROW_CLASSES =
  "grid min-h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 px-4.5 py-3 text-text no-underline " +
  "hover:bg-primary-soft @max-[20em]/c7:grid-cols-[minmax(0,1fr)]";
const NARROW_HIDDEN = "@max-[20em]/c7:hidden";

/**
 * Ligne « Ajouter mon adresse e-mail » du groupe « Votre compte » de C7 (ticket 027-e, CA1 ; maquette, planche 1a) :
 * action secondaire, affichée par C7 seulement si le compte n'a pas d'adresse prouvée. Elle ouvre le sous-écran
 * (`ProgressLink`, règle du ticket 046).
 */
export async function AddEmailAccountRow() {
  const t = await getTranslations("clientAccount.addEmail");
  return (
    <li className="border-t border-border first:border-t-0">
      <ProgressLink href={CLIENT_ADD_EMAIL_PATH} data-add-email="" className={ROW_CLASSES}>
        <MailIcon className={`text-primary-text ${NARROW_HIDDEN}`} />
        <span className="flex min-w-0 flex-col">
          <span className="font-semibold">{t("action")}</span>
          <span className="text-[0.9375rem] text-text-muted">{t("hint")}</span>
        </span>
        <NextIcon className={`text-text-muted rtl:-scale-x-100 ${NARROW_HIDDEN}`} />
      </ProgressLink>
    </li>
  );
}
