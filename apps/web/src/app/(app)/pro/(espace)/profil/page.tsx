import {
  DISPLAY_NAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH,
  PROFESSION_MAX_LENGTH,
  groupMoroccanMobileInput,
} from "@rdv/domain";
import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { COUNT_MARKER, MAX_MARKER } from "../../../../../pro-profile/counter-template";
import type { ProfileFormState } from "../../../../../pro-profile/profile-flow";
import { requireProfileStep } from "../../../../../server/pro-guard";
import { BACK_FROM_SLOTS_PARAM, BACK_FROM_SLOTS_VALUE } from "../../../../../auth/back-from-slots";
import { SETUP_STEP_COUNT, SetupHeader } from "../setup-header";
import { type ProfileLabels, ProfileForm } from "./profile-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proProfile");
  return { title: `${t("title")} · Rendo` };
}

/**
 * Écran P2 « Votre profil » (ticket 009 ; maquette `p2-votre-profil.md`, version 2) : nom affiché, métier (texte
 * libre, facultatif) et numéro WhatsApp (obligatoire, déclaré sans code, jamais montré aux clients). Première
 * étape de la mise en route, dans le thème du professionnel (Argile pour un nouveau compte, posé par la mise en
 * page). Un profil complet (nom et numéro) va directement à l'agenda (CA6) ; un compte sans numéro arrive ici avec
 * son nom et son métier déjà remplis.
 */
export default async function ProProfilePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Retour depuis P3 (ticket 010) : le profil complet s'ouvre ici au lieu de renvoyer à l'agenda.
  const isBackFromSlots = (await searchParams)[BACK_FROM_SLOTS_PARAM] === BACK_FROM_SLOTS_VALUE;
  const { account } = await requireProfileStep({ isBackFromSlots });
  const [t, tSetup, tCommon, tSettings, tProduct, requestLocale] = await Promise.all([
    getTranslations("proProfile"),
    getTranslations("proSetup"),
    getTranslations("common"),
    getTranslations("proSettings"),
    getTranslations("product"),
    getLocale(),
  ]);
  const locale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;

  const labels: ProfileLabels = {
    title: t("title"),
    intro: t("intro"),
    nameLabel: t("nameLabel"),
    nameHint: t("nameHint"),
    professionLabel: t("professionLabel"),
    optional: tCommon("optional"),
    professionHint: t("professionHint"),
    phoneLabel: t("phoneLabel"),
    phoneHint: t("phoneHint"),
    counterTemplate: t("counter", { n: COUNT_MARKER, max: MAX_MARKER }),
    previewTitle: t("preview.title"),
    previewNote: t("preview.note"),
    continue: t("continue"),
    saving: tCommon("saving"),
    offline: tCommon("offline"),
    saveFailed: t("error.saveFailed"),
    errors: {
      nameRequired: t("error.nameRequired"),
      nameTooShort: t("error.nameTooShort", { min: DISPLAY_NAME_MIN_LENGTH }),
      nameTooLong: t("error.nameTooLong", { max: DISPLAY_NAME_MAX_LENGTH }),
      professionTooLong: t("error.professionTooLong", { max: PROFESSION_MAX_LENGTH }),
      phoneRequired: t("error.phoneRequired"),
      invalidPhone: t("error.invalidPhone"),
      notMoroccanMobile: t("error.notMoroccanMobile"),
      phoneTaken: t("error.phoneTaken"),
    },
  };

  // Nom déjà connu : celui du profil (compte créé avant le numéro), sinon celui du compte (Google, ticket 013).
  const initialState: ProfileFormState = {
    values: {
      displayName: account.professional?.displayName ?? account.userName.slice(0, DISPLAY_NAME_MAX_LENGTH),
      profession: account.professional?.profession ?? "",
      // Numéro déjà déclaré (retour depuis P3) : remis en groupes, sans « +212 », affiché à part.
      phone: account.professional?.declaredPhoneE164
        ? groupMoroccanMobileInput(account.professional.declaredPhoneE164)
        : "",
    },
    errors: {},
    isSaveFailed: false,
  };

  return (
    <>
      <SetupHeader
        current={1}
        stepLabel={tSetup("step", { current: 1, total: SETUP_STEP_COUNT, name: tSetup("stepName.profile") })}
        signOutLabel={tSettings("logout.label")}
        productName={tProduct("name")}
        locale={locale}
      />
      <ProfileForm labels={labels} initialState={initialState} isBackFromSlots={isBackFromSlots} />
    </>
  );
}
