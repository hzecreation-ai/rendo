/* global self, clients */
// ESSAI JETABLE du ticket 006 : service worker limité aux adresses /essai-006/.
// La notification envoyée par le serveur n'a pas de contenu : le texte affiché est fixé ici.

self.addEventListener("push", (event) => {
  const time = new Date().toLocaleTimeString("fr-FR", { timeZone: "Africa/Casablanca" });
  event.waitUntil(
    self.registration.showNotification("Rendo : essai réussi", {
      body: `Notification reçue à ${time} (heure du Maroc).`,
      tag: `essai-006-${Date.now()}`,
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow("/essai-006?depuis=notification"));
});
