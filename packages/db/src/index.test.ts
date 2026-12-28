import { describe, expect, it } from "vitest";
import * as db from "./index";

// Garde-fou du cloisonnement (ticket 002, CA4) : la liste des valeurs exportées par `@rdv/db` est figée ici.
// Ajouter une fonction exportée oblige à modifier ce test, donc à se demander si elle lit `Client` ou
// `Appointment` sans le filtre du professionnel (seules exceptions : fonctions réservées à la tâche
// planifiée et aux webhooks, nommées comme telles).
describe("exports de @rdv/db", () => {
  it("n'exposent que les fonctions prévues", () => {
    const functions = Object.entries(db)
      .filter(([, value]) => typeof value === "function")
      .map(([name]) => name)
      .sort();
    expect(functions).toEqual([
      "BookingClosedError",
      "BookingKeyTakenError",
      "PhoneTakenError",
      "RecordNotFoundError",
      "SlotTakenError",
      "UpcomingAppointmentsChangedError",
      "VideoBookingClosedError",
      "applyClientReplyByAccessLink",
      "claimDueReminderForJob",
      "clearDeclaredPhone",
      "countSubscriptionNoticesSince",
      "createAccessLinkForJob",
      "createDbClient",
      "createJoinVideoLinkFromManageLink",
      "createManageLinkForBookedAppointment",
      "deleteClientAccount",
      "deleteExpiredAccessLinks",
      "deleteExpiredAuthCodeMessages",
      "deleteExpiredPushSubscriptionForSender",
      "deleteExpiredRateLimitCounters",
      "deleteExpiredVerifications",
      "deleteOldProcessedWebhooks",
      "deletePushSubscription",
      "endSessionsOfDeletingAccount",
      "eraseDueAccountsForJob",
      "failInterruptedRemindersForJob",
      "findAccessLinkAppointment",
      "findAccessLinkProfessional",
      "findAccessLinkVideoAppointment",
      "findAuthCodeMessageState",
      "findBookingReceipt",
      "findBookingReceiptPhone",
      "findLatestAuthCodeMessageState",
      "findManagedAppointment",
      "findProAccountByUserId",
      "findProPushTarget",
      "findProfessionalBySlug",
      "findProfessionalByUserId",
      "findProvenPhoneOwnerId",
      "findSubscriptionNoticeRecipientForJob",
      "forClientAccount",
      "forProfessional",
      "generateAccessToken",
      "getAppointmentLocale",
      "getDb",
      "getProfessionalSubscription",
      "hasPushSubscription",
      "hashAccessToken",
      "hashWhatsAppMessageId",
      "incrementRateLimitCounter",
      "isAccountDeletionRequested",
      "isDatabaseReachable",
      "isPhoneTakenByAnotherAccount",
      "isSlotOverlapError",
      "listSubscriptionFactsForJob",
      "listSubscriptionNoticesForJob",
      "loadSubscriptionFacts",
      "markSubscriptionNotice",
      "readRateLimitCounter",
      "recordAuthCodeMessage",
      "recordLiveKitEventForWebhook",
      "recordWhatsAppAuthCodeSent",
      "recordWhatsAppEventForWebhook",
      "releaseClaimedReminderForJob",
      "reserveSubscriptionNotice",
      "saveProfessionalProfile",
      "savePushSubscription",
      "sendClaimedReminderForJob",
      "syncClientAccountLinks",
      "toSubscriptionFacts",
      "verificationIdentifierHasher",
    ]);
  });
});
