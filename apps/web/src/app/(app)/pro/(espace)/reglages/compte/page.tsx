import {
  DISPLAY_NAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH,
  PROFESSION_MAX_LENGTH,
  formatClientPhone,
} from "@rdv/domain";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PRO_SETTINGS_PATH } from "../../../../../../auth/paths";
import type { AccountFormState } from "../../../../../../pro-account/account-flow";
import { bookingLinkOf, displayedLinkOf, splitAroundLink } from "../../../../../../pro-link/booking-link";
import { COUNT_MARKER, MAX_MARKER } from "../../../../../../pro-profile/counter-template";
import { siteOrigin } from "../../../../../../seo/site";
import { requireReadyPro } from "../../../../../../server/pro-guard";
import { ProMenuFrame } from "../../menu-frame";
import { type AccountLabels, AccountForm } from "./account-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proAccount");
  return { title: t("pageTitle") };
}

/**
 * Écran P11 « Votre compte » (ticket 034 ; maquette `p11-votre-compte.md`, validée le 2026-12-18, décision 50) :
 * le professionnel corrige son nom affiché et son métier. Son lien ne change pas (architecture partie 5.5) ; la
 * page du lien, l'aperçu du lien et les rappels à venir lisent le nom au moment où ils servent (CA3). Ouvert par la
 * ligne « Votre compte » des Réglages et par le nom en bas du menu de côté.
 *
 * Écran secondaire des Réglages (comme P3 sous les Réglages) : sur téléphone, barre du haut avec la flèche
 * « Retour aux réglages » et sans menu du bas ; sur ordinateur, le lien « Réglages » au-dessus du titre.
 */
export default async function ProAccountPage() {
  const { user, professional } = await requireReadyPro();
  const [t, tProfile, tCommon, tSettings] = await Promise.all([
    getTranslations("proAccount"),
    getTranslations("proProfile"),
    getTranslations("common"),
    getTranslations("proSettings"),
  ]);
  const link = displayedLinkOf(bookingLinkOf(siteOrigin(process.env), professional.slug));

  // Champs : les clés de P2, un seul texte et une seule règle (fiche du ticket, « Textes exacts »).
  const labels: AccountLabels = {
    title: t("title"),
    intro: t("intro"),
    back: tSettings("back"),
    nameLabel: tProfile("nameLabel"),
    nameHint: tProfile("nameHint"),
    professionLabel: tProfile("professionLabel"),
    optional: tCommon("optional"),
    professionHint: tProfile("professionHint"),
    counterTemplate: tProfile("counter", { n: COUNT_MARKER, max: MAX_MARKER }),
    linkUnchanged: splitAroundLink(t("linkUnchanged", { link }), link),
    save: t("save"),
    saving: tCommon("saving"),
    offline: tCommon("offline"),
    saveFailed: t("error.saveFailed"),
    loginTitle: t("login.title"),
    loginEmail: t("login.email"),
    loginPhone: t("login.phone"),
    loginPrivate: t("login.private"),
    errors: {
      nameRequired: tProfile("error.nameRequired"),
      nameTooShort: tProfile("error.nameTooShort", { min: DISPLAY_NAME_MIN_LENGTH }),
      nameTooLong: tProfile("error.nameTooLong", { max: DISPLAY_NAME_MAX_LENGTH }),
      professionTooLong: tProfile("error.professionTooLong", { max: PROFESSION_MAX_LENGTH }),
    },
  };

  const initialState: AccountFormState = {
    values: { displayName: professional.displayName, profession: professional.profession },
    errors: {},
    isSaveFailed: false,
  };

  return (
    <ProMenuFrame
      current="settings"
      secondary={{ backHref: PRO_SETTINGS_PATH, backLabel: tSettings("backLabel"), title: t("title") }}
    >
      <AccountForm
        labels={labels}
        initialState={initialState}
        backHref={PRO_SETTINGS_PATH}
        login={{
          email: user.email,
          // Numéro saisi sur P2 (ticket 009) ; le numéro prouvé par un code WhatsApp viendra avec l'étape 9.
          phone: professional.declaredPhoneE164 ? formatClientPhone(professional.declaredPhoneE164) : null,
        }}
      />
    </ProMenuFrame>
  );
}
