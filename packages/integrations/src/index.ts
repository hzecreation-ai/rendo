// Clients des services externes (WhatsApp, LiveKit, e-mail, notifications) derrière des interfaces,
// et leurs « faux » pour les tests : e-mail au ticket 008 (interface et faux ; envoi réel au 012),
// puis tickets 021-a, 022-a, 024.
// Dépend de `@rdv/domain` (types) seulement, jamais de `@rdv/db` (architecture, partie 4).
export { EmailSendError, maskEmailAddress, type EmailMessage, type EmailSender } from "./email/email-sender";
export { FakeEmailSender, outboxFileName, type FakeEmailSenderOptions } from "./email/fake-email-sender";
