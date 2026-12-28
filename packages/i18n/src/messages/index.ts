import type { AppLocale } from "../locales";
import arAccountDeleted from "./ar/accountDeleted.json";
import arAccountDeletion from "./ar/accountDeletion.json";
import arAppointment from "./ar/appointment.json";
import arAuthCode from "./ar/authCode.json";
import arAuthGoogle from "./ar/authGoogle.json";
import arBooking from "./ar/booking.json";
import arClientAccount from "./ar/clientAccount.json";
import arClientAppointment from "./ar/clientAppointment.json";
import arClientAppointments from "./ar/clientAppointments.json";
import arClientLogin from "./ar/clientLogin.json";
import arCommon from "./ar/common.json";
import arEmail from "./ar/email.json";
import arErrorPage from "./ar/errorPage.json";
import arLanding from "./ar/landing.json";
import arManifest from "./ar/manifest.json";
import arNotFound from "./ar/notFound.json";
import arOffline from "./ar/offline.json";
import arPreview from "./ar/preview.json";
import arPrivacy from "./ar/privacy.json";
import arProAccount from "./ar/proAccount.json";
import arProAgenda from "./ar/proAgenda.json";
import arProAppointment from "./ar/proAppointment.json";
import arProClient from "./ar/proClient.json";
import arProClients from "./ar/proClients.json";
import arProLink from "./ar/proLink.json";
import arProduct from "./ar/product.json";
import arProLogin from "./ar/proLogin.json";
import arProNav from "./ar/proNav.json";
import arProProfile from "./ar/proProfile.json";
import arProSettings from "./ar/proSettings.json";
import arProSetup from "./ar/proSetup.json";
import arProSlots from "./ar/proSlots.json";
import arProSpace from "./ar/proSpace.json";
import arProSubscription from "./ar/proSubscription.json";
import arProTheme from "./ar/proTheme.json";
import arPush from "./ar/push.json";
import arSampleElements from "./ar/sampleElements.json";
import arTerms from "./ar/terms.json";
import arTime from "./ar/time.json";
import arVideo from "./ar/video.json";
import arWhatsapp from "./ar/whatsapp.json";
import frAccountDeleted from "./fr/accountDeleted.json";
import frAccountDeletion from "./fr/accountDeletion.json";
import frAppointment from "./fr/appointment.json";
import frAuthCode from "./fr/authCode.json";
import frAuthGoogle from "./fr/authGoogle.json";
import frBooking from "./fr/booking.json";
import frClientAccount from "./fr/clientAccount.json";
import frClientAppointment from "./fr/clientAppointment.json";
import frClientAppointments from "./fr/clientAppointments.json";
import frClientLogin from "./fr/clientLogin.json";
import frCommon from "./fr/common.json";
import frEmail from "./fr/email.json";
import frErrorPage from "./fr/errorPage.json";
import frLanding from "./fr/landing.json";
import frManifest from "./fr/manifest.json";
import frNotFound from "./fr/notFound.json";
import frOffline from "./fr/offline.json";
import frPreview from "./fr/preview.json";
import frPrivacy from "./fr/privacy.json";
import frProAccount from "./fr/proAccount.json";
import frProAgenda from "./fr/proAgenda.json";
import frProAppointment from "./fr/proAppointment.json";
import frProClient from "./fr/proClient.json";
import frProClients from "./fr/proClients.json";
import frProLink from "./fr/proLink.json";
import frProduct from "./fr/product.json";
import frProLogin from "./fr/proLogin.json";
import frProNav from "./fr/proNav.json";
import frProProfile from "./fr/proProfile.json";
import frProSettings from "./fr/proSettings.json";
import frProSetup from "./fr/proSetup.json";
import frProSlots from "./fr/proSlots.json";
import frProSpace from "./fr/proSpace.json";
import frProSubscription from "./fr/proSubscription.json";
import frProTheme from "./fr/proTheme.json";
import frPush from "./fr/push.json";
import frSampleElements from "./fr/sampleElements.json";
import frTerms from "./fr/terms.json";
import frTime from "./fr/time.json";
import frVideo from "./fr/video.json";
import frWhatsapp from "./fr/whatsapp.json";

/**
 * Messages de l'interface, un fichier par écran (espace de noms) et par langue : `messages/fr/<écran>.json`
 * et `messages/ar/<écran>.json`. Deux tickets menés en parallèle écrivent ainsi dans des fichiers différents ;
 * ils n'ajoutent chacun qu'une ligne par langue ci-dessous (une ligne par écran, rangées par ordre alphabétique).
 *
 * Le français sert de référence pour les types ; `messages.test.ts` vérifie que l'arabe a exactement les mêmes clés
 * et que chaque fichier du dossier est bien déclaré ici.
 */
const fr = {
  accountDeleted: frAccountDeleted,
  accountDeletion: frAccountDeletion,
  appointment: frAppointment,
  authCode: frAuthCode,
  authGoogle: frAuthGoogle,
  booking: frBooking,
  clientAccount: frClientAccount,
  clientAppointment: frClientAppointment,
  clientAppointments: frClientAppointments,
  clientLogin: frClientLogin,
  common: frCommon,
  email: frEmail,
  errorPage: frErrorPage,
  landing: frLanding,
  manifest: frManifest,
  notFound: frNotFound,
  offline: frOffline,
  preview: frPreview,
  privacy: frPrivacy,
  proAccount: frProAccount,
  proAgenda: frProAgenda,
  proAppointment: frProAppointment,
  proClient: frProClient,
  proClients: frProClients,
  product: frProduct,
  proLink: frProLink,
  proLogin: frProLogin,
  proNav: frProNav,
  proProfile: frProProfile,
  proSettings: frProSettings,
  proSetup: frProSetup,
  proSlots: frProSlots,
  proSpace: frProSpace,
  proSubscription: frProSubscription,
  proTheme: frProTheme,
  push: frPush,
  sampleElements: frSampleElements,
  terms: frTerms,
  time: frTime,
  video: frVideo,
  whatsapp: frWhatsapp,
};

export type Messages = typeof fr;

const ar: Messages = {
  accountDeleted: arAccountDeleted,
  accountDeletion: arAccountDeletion,
  appointment: arAppointment,
  authCode: arAuthCode,
  authGoogle: arAuthGoogle,
  booking: arBooking,
  clientAccount: arClientAccount,
  clientAppointment: arClientAppointment,
  clientAppointments: arClientAppointments,
  clientLogin: arClientLogin,
  common: arCommon,
  email: arEmail,
  errorPage: arErrorPage,
  landing: arLanding,
  manifest: arManifest,
  notFound: arNotFound,
  offline: arOffline,
  preview: arPreview,
  privacy: arPrivacy,
  proAccount: arProAccount,
  proAgenda: arProAgenda,
  proAppointment: arProAppointment,
  proClient: arProClient,
  proClients: arProClients,
  product: arProduct,
  proLink: arProLink,
  proLogin: arProLogin,
  proNav: arProNav,
  proProfile: arProProfile,
  proSettings: arProSettings,
  proSetup: arProSetup,
  proSlots: arProSlots,
  proSpace: arProSpace,
  proSubscription: arProSubscription,
  proTheme: arProTheme,
  push: arPush,
  sampleElements: arSampleElements,
  terms: arTerms,
  time: arTime,
  video: arVideo,
  whatsapp: arWhatsapp,
};

export const MESSAGES: Record<AppLocale, Messages> = { fr, ar };
