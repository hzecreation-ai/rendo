// Logique métier pure : aucune base, aucun réseau, aucun React (architecture, partie 4).
export { getUtcOffsetMinutes } from "./time/time-zone";

// Ticket 038 : langue des écrans et des messages, un seul type pour tout le paquet.
export type { Locale } from "./locale/locale";

// Ticket 003 : créneaux libres, fuseaux horaires, affichage des heures.
export * from "./slots";

// Ticket 004 : statuts, rappels, fenêtre de visio, compteurs d'usage.
export * from "./appointments/appointment-status";
export * from "./appointments/cancellation";
// Ticket 018 : écran P6, annulation par le professionnel.
export * from "./appointments/pro-cancellation";
export * from "./reminders/reminder-schedule";
export * from "./reminders/reminder-reply";
export * from "./reminders/reminder-delivery";
export * from "./reminders/reminder-template";
// Ticket 021-c : envoi des messages dus par la tâche planifiée.
export * from "./reminders/reminder-dispatch";
// Ticket 021-f : état des messages et réponse du client sur P6, étiquette « Message en échec » sur P5.
export * from "./reminders/reminder-display";
export * from "./video/video-access";
export * from "./usage/usage-counters";

// Ticket 022-b : entrée dans la salle de visio (rôle, refus, place libre) et minutes-participant.
export * from "./video/video-room-entry";
// Ticket 022-d : boutons « Rejoindre la visio » (C4, P6) et étiquette « Visio ouverte » (P5).
export * from "./video/video-join";

// Ticket 008 : connexion du professionnel par code e-mail, limitation de débit réutilisable.
export * from "./auth/login-code";
export * from "./rate-limit/rate-limit";
// Ticket 027-f : état d'envoi d'un code WhatsApp (numéro sans WhatsApp signalé après coup).
export * from "./auth/auth-code-delivery";

// Ticket 032-b puis 009 : lien de réservation (forme, mots réservés, création).
export * from "./professional/slug";

// Ticket 009 : écran P2 (nom, métier, numéro WhatsApp déclaré) et étape de la mise en route.
export * from "./professional/profile";
export * from "./professional/phone-input";
export * from "./professional/pro-mobile";
export * from "./professional/onboarding";
// Ticket 036 : suppression du compte du professionnel (deux temps, délai d'effacement, rendez-vous proche).
export * from "./professional/account-deletion";

// Ticket 014 : écran C1 « Choisir un créneau » (bande de jours, heures par moment de la journée, adresses C1 → C2).
export * from "./booking/slot-picker";
export * from "./booking/booking-params";
export * from "./professional/initials";

// Ticket 015 : écran C2 « Vos coordonnées » (nom et numéro WhatsApp du client).
export * from "./booking/client-details";
export * from "./booking/client-phone";

// Ticket 016-a : agenda du professionnel (affichage, adresse, ordre et statuts des rendez-vous).
export * from "./agenda/agenda-request";
export * from "./agenda/agenda-appointments";
// Ticket 016-b : affichage Semaine (bornes de la grille, chevauchements, titre).
export * from "./agenda/agenda-week";
// Ticket 016-c : affichage Mois (semaines de la grille, nombre de rendez-vous par jour, titre).
export * from "./agenda/agenda-month";

// Ticket 017 : aperçu du lien du professionnel (phrase de l'aperçu, initiales de l'image).
export * from "./link-preview/link-preview";

// Ticket 021-b : fin de validité des liens personnels du rendez-vous (`/rdv/{jeton}`, `/visio/{jeton}`).
export * from "./appointments/access-link-expiry";

// Ticket 019 : écrans P7 « Vos clients » et P8 « Fiche d'un client » (nombres, ordre, recherche, pages, dates).
export * from "./clients/client-list";

// BUG-031 : durée de conservation des événements de webhook déjà traités.
export * from "./webhooks/processed-webhook";

// Ticket 059-a : règle de l'abonnement (échéance, état, réservations ouvertes, aperçus, contrôles des saisies) ; ticket 059-q :
// formules sans et avec visio.
export * from "./subscription/subscription-status";
// Ce que les écrans montrent de l'abonnement (ticket 059-j).
export * from "./subscription/subscription-display";
export * from "./subscription/subscription-entry";
// Ticket 059-c : réglages d'ouverture de l'abonnement, lus par le site et par la tâche planifiée.
export * from "./subscription/subscription-settings";
// Ticket 059-h : e-mail d'abonnement du jour, heure d'envoi, plafond et délai entre deux essais.
export * from "./subscription/subscription-notice";
// Ticket 059-p : adresse de la page « Conditions de l'abonnement ».
export * from "./subscription/subscription-terms";
