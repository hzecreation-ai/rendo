# Ticket 027-f — Numéro sans WhatsApp signalé après l'envoi du code

- **Statut** : en cours
- **Taille** : S
- **Étape** : 9 — Le compte client
- **Ticket parent** : 027
- **Dépendances** : 027-a (écran du code commun, envoi par `WhatsAppClient`) ; 021-d (webhook WhatsApp) ; maquette C6 validée (encadré 4g) ; textes fixés par le PO
- **Besoins** : décision 17.7 (code sur WhatsApp, jamais de SMS) ; architecture parties 8.1, 9.3 ; avis de l'architecte `docs/revues/2026-12-19-maquettes-etape-9-architecte.md`, partie 2
- **Recette PO** : requise (texte de l'encadré 4g)
- **Branche** : `feature/027-f-numero-sans-whatsapp`

## Besoin (porteur)
« Ni mot de passe ni SMS » (décision 17.7). Un client ou un professionnel qui tape un numéro sans WhatsApp doit le savoir vite et se voir proposer l'e-mail, au lieu d'attendre un code qui n'arrivera jamais.

## Objectif
Quand Meta signale, quelques secondes après l'envoi, que le code n'a pas pu être remis parce que le numéro n'a pas WhatsApp (code 131026), l'écran du code l'affiche (encadré 4g) et propose l'e-mail. Le cas où Meta refuse tout de suite est déjà traité par 027-a.

## Critères d'acceptation
- [ ] CA1 : table `AuthCodeMessage` (`id`, `waMessageId` unique, `phoneKey` = empreinte HMAC du numéro comme `rateLimitKey`, `status`, `errorCode`, `createdAt`, `expiresAt` = 24 h) ; aucun numéro en clair ; ligne écrite à chaque code accepté par Meta.
- [ ] CA2 : webhook : un statut dont le message n'est pas un rappel est cherché dans `AuthCodeMessage` (`recordWhatsAppEventForWebhook`) et met à jour son état ; le reste du webhook ne change pas ; idempotent.
- [ ] CA3 : écran du code (composant commun de 027-a) : avec JavaScript, état demandé toutes les 3 s pendant 30 s au plus par une action serveur qui reçoit l'`id` opaque et ne rend que l'état ; arrêt dès `DELIVERED`, `READ` ou `FAILED`. `FAILED` + 131026 → encadré 4g ; autre échec → « envoi impossible ».
- [ ] CA4 : « Recevoir un nouveau code » : si le dernier code de ce numéro a échoué en 131026 dans les 24 h, encadré 4g **sans nouvel envoi** (marche aussi sans JavaScript).
- [ ] CA5 : purge quotidienne de `apps/jobs` : lignes expirées effacées (test d'intégration).
- [ ] CA6 : tests : faux `WhatsAppClient` et faux webhook (échec immédiat, échec après coup, remis) ; un autre client ne peut rien lire avec un `id` deviné (aucune donnée personnelle rendue) ; Playwright Chromium et WebKit `fr` et `ar` sur C6 ; suite complète verte ; captures validées par le porteur.
- [ ] CA7 : derrière `CLIENT_ACCOUNT_VISIBLE` (C6) ; P1, P2 et P9 en profitent par le composant commun, derrière `PRO_WHATSAPP_LOGIN_VISIBLE`.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : l'interrogation s'arrête sans message d'erreur si le réseau coupe
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` : client qui passe à WhatsApp puis revient
- [x] Français et arabe (droite à gauche)

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| Encadré 4g (clé commune `authCode.*` fixée par le PO) | à fixer par le PO (prudent : « ne semble pas avoir WhatsApp », 131026 couvre aussi une application trop ancienne) | ☐ |

## Hors périmètre
- SMS (jamais).
- Prévenir le professionnel qu'un client n'a pas WhatsApp (déjà fait pour les rappels, ticket 021-c).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-19, architecte : sous-ticket créé après les maquettes de l'étape 9 (question du designer, `c6-compte-client.md` partie 10). La documentation de Meta ne dit pas si 131026 arrive dans la réponse ou par webhook (vérifié le 2026-12-19) : 027-a traite la réponse, ce ticket le webhook. À fusionner avant 027-z ; peut être fait en parallèle de 027-b (ne touche pas C7).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester
1. Suite complète : `pnpm check` puis `pnpm test:e2e` → vert.
2. Test ciblé :
3. Sur l'appareil de test :

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
