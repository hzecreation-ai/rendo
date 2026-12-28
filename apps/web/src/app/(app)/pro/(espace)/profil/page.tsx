import {
  DISPLAY_NAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH,
  PROFESSION_MAX_LENGTH,
  formatClientPhone,
  groupMoroccanMobileInput,
} from "@rdv/domain";
import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import type { WhatsAppCodeLabels } from "../../../../../auth-code/whatsapp-code-form";
import { PRO_RETURN_PARAM, safeProReturnPath } from "../../../../../auth/pro-return-path";
import { COUNT_MARKER, MAX_MARKER } from "../../../../../pro-profile/counter-template";
import { hasOnlyDeclaredPhone } from "../../../../../pro-profile/profile-next-path";
import { isProWhatsAppLoginVisible } from "../../../../../server/feature-flags";
import type { ProfileFormState } from "../../../../../pro-profile/profile-flow";
import { requireProfileStep } from "../../../../../server/pro-guard";
import { BACK_FROM_SLOTS_PARAM, BACK_FROM_SLOTS_VALUE } from "../../../../../auth/back-from-slots";
import { SETUP_STEP_COUNT, SetupHeader } from "../setup-header";
import {
  type EmailProofLabels,
  type PhoneProofLabels,
  type ProfileLabels,
  ProfileForm,
} from "./profile-form";

/** Repère remplacé par le numéro dans la phrase « Nous avons envoyé un code … au {phone}. ». */
const PHONE_MARKER = "\u0000phone\u0000";
/** Repère remplacé par l'adresse dans la phrase « Nous avons envoyé un code à 6 chiffres à {email}. ». */
const EMAIL_MARKER = "\u0000email\u0000";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proProfile");
  return { title: `${t("title")} · Rendo` };
}

/**
 * Écran P2 « Votre profil » (ticket 009 ; maquette `p2-votre-profil.md`, version 2) : nom affiché, métier (texte
 * libre, facultatif) et numéro WhatsApp (obligatoire, déclaré sans code, jamais montré aux clients). Première
 * étape de la mise en route, dans le thème du professionnel (Argile pour un nouveau compte, posé par la mise en
 * page). Une fois des créneaux enregistrés, un profil complet va directement à l'agenda (CA6) ; avant, il se corrige
 * ici (BUG-058). Un compte sans numéro arrive ici avec son nom et son métier déjà remplis.
 */
export default async function ProProfilePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  // Retour depuis P3, par son lien (ticket 010) ou par le navigateur (BUG-058) : le profil complet s'ouvre ici.
  const { account, isBackFromSlots } = await requireProfileStep({
    isFromSlotsLink: query[BACK_FROM_SLOTS_PARAM] === BACK_FROM_SLOTS_VALUE,
    returnPath: query[PRO_RETURN_PARAM],
  });
  const [t, tSetup, tCommon, tSettings, tProduct, tCode, tAccount, requestLocale] = await Promise.all([
    getTranslations("proProfile"),
    getTranslations("proSetup"),
    getTranslations("common"),
    getTranslations("proSettings"),
    getTranslations("product"),
    getTranslations("authCode"),
    getTranslations("proAccount"),
    getLocale(),
  ]);
  // Ticket 040-a : interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé, le numéro est prouvé par un code WhatsApp.
  const isPhoneProofOn = isProWhatsAppLoginVisible();
  const isProveOnce = isPhoneProofOn && hasOnlyDeclaredPhone(account) && !isBackFromSlots;
  const provenPhone =
    isPhoneProofOn && account.provenPhoneE164 ? formatClientPhone(account.provenPhoneE164) : undefined;
  // Ticket 040-b, CA5 : entré par WhatsApp, sans adresse prouvée → P2 demande l'adresse (l'adresse provisoire n'est
  // jamais lue ni affichée).
  const isEmailRequired = isPhoneProofOn && !account.hasProvenEmail && account.hasProvenPhone;
  const returnPath = safeProReturnPath(query[PRO_RETURN_PARAM]) ?? undefined;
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
    phoneHint: isPhoneProofOn ? t("phoneHintCode") : t("phoneHint"),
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
    phoneProof: isPhoneProofOn ? phoneProofLabels() : undefined,
    emailProof: isEmailRequired ? emailProofLabels() : undefined,
  };

  function emailProofLabels(): EmailProofLabels {
    const [sentToBefore = "", sentToAfter = ""] = tCode("sentToEmail", { email: EMAIL_MARKER }).split(
      EMAIL_MARKER,
    );
    return {
      emailLabel: tCode("emailLabel"),
      emailHint: t("emailHint"),
      emailErrors: {
        emptyEmail: tCode("error.emptyEmail"),
        invalidEmail: tCode("error.invalidEmail"),
        emailTaken: tCode("error.emailTaken"),
      },
      // Second temps sur la vue commune du code e-mail (ticket 056) : seul le second temps est affiché sur P2 ; l'adresse
      // et « Continuer » du premier temps sont ceux de P2 (mêmes clés, repris ici pour la forme commune).
      code: {
        emailLabel: tCode("emailLabel"),
        send: t("continue"),
        codeTitle: tCode("confirmEmailTitle"),
        sentToBefore,
        sentToAfter,
        codeLabel: tCode("label"),
        codeHint: tCode("hintEmail"),
        submit: tCode("submit"),
        signingIn: tCode("checking"),
        sending: tCode("sending"),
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
      },
    };
  }

  function phoneProofLabels(): PhoneProofLabels {
    const [sentToBefore = "", sentToAfter = ""] = tCode("sentToPhone", { phone: PHONE_MARKER }).split(
      PHONE_MARKER,
    );
    const sendErrors: PhoneProofLabels["sendErrors"] = {
      expiredCode: tCode("error.expiredCode"),
      tooManyAttempts: tCode("error.tooManyAttempts"),
      tooManyRequests: tCode("error.tooManyRequests"),
      sendFailed: tCode("error.sendFailed"),
      // Pas de repli par e-mail ici : c'est ce numéro qu'il faut prouver (maquette, partie 2.1).
      noWhatsApp: tCode("error.noWhatsAppNoAlt"),
      codesPaused: tCode("error.codesPaused"),
      generic: tCommon("error.generic"),
      deletionInProgress: tAccount("deletionInProgress"),
    };
    const code: WhatsAppCodeLabels = {
      phoneLabel: t("phoneLabel"),
      phoneHint: t("phoneHintCode"),
      send: t("continue"),
      sending: tCommon("saving"),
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
        ...sendErrors,
        emptyPhone: t("error.phoneRequired"),
        invalidPhone: t("error.invalidPhone"),
        phoneTaken: t("error.phoneTaken"),
        emptyCode: tCode("error.emptyCode"),
        wrongCode: tCode("error.wrongCode"),
      },
    };
    return {
      code,
      notReceived: tCode("notReceivedCheckPhone"),
      sendErrors,
      verified: t("phoneVerified"),
      proven: t("phoneProven"),
      proveOnce: t("proveOnce"),
      codesPausedContinue: t("codesPausedContinue"),
    };
  }

  // Nom déjà connu : celui du profil (compte créé avant le numéro), sinon celui du compte (Google, ticket 013).
  const initialState: ProfileFormState = {
    values: {
      displayName: account.professional?.displayName ?? account.userName.slice(0, DISPLAY_NAME_MAX_LENGTH),
      profession: account.professional?.profession ?? "",
      // Numéro déjà déclaré (retour depuis P3) : remis en groupes, sans « +212 », affiché à part.
      phone: account.professional?.declaredPhoneE164
        ? groupMoroccanMobileInput(account.professional.declaredPhoneE164)
        : "",
      ...(isEmailRequired ? { email: "" } : {}),
    },
    errors: {},
    isSaveFailed: false,
  };

  return (
    <>
      <SetupHeader
        current={1}
        stepLabel={
          // Ticket 040-a, CA5 : la mise en route est faite, pas d'« Étape 1 sur 2 » (maquette, planche 1c).
          isProveOnce
            ? undefined
            : tSetup("step", { current: 1, total: SETUP_STEP_COUNT, name: tSetup("stepName.profile") })
        }
        signOutLabel={tSettings("logout.label")}
        productName={tProduct("name")}
        locale={locale}
      />
      <ProfileForm
        labels={labels}
        initialState={initialState}
        isBackFromSlots={isBackFromSlots}
        provenPhone={provenPhone}
        isProveOnce={isProveOnce}
        isEmailRequired={isEmailRequired}
        returnField={returnPath ? { name: PRO_RETURN_PARAM, value: returnPath } : undefined}
      />
    </>
  );
}
