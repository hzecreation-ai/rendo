-- Ticket 021-c : heure de la dernière tentative d'envoi d'un message WhatsApp (`Reminder`).
-- Posée par la tâche planifiée quand elle choisit un message (avec la marque « envoi en cours » dans `errorCode`) :
-- elle distingue un envoi qui vient de commencer dans un autre passage d'un envoi interrompu (tâche arrêtée), que
-- le passage suivant passe à `FAILED` sans jamais le renvoyer.

-- AlterTable
ALTER TABLE "Reminder" ADD COLUMN "lastAttemptAt" TIMESTAMPTZ(3);
