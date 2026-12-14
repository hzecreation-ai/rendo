# Registre des sources métier

> Tenu par le `product-owner` **dès la première règle métier**. Chaque règle, valeur ou seuil du produit y figure, avec son fondement.
> **[F]** fondé sur une source publiée (citée) ; **[P]** choix du projet (raisonnable, mais non publié tel quel).
> Si le domaine est sensible (voir `CLAUDE.md`), chaque ligne **[P]** est relue par un professionnel avant la publication publique. Ici, domaine classé « courant » et relecture juridique annulée par le porteur (2026-12-14) : colonne « Relu par un pro » = sans objet.

| Id | Règle ou valeur | Valeur retenue | [F] / [P] | Source (auteur, année, titre, page) | Ticket / ADR | Relu par un pro (date) |
|---|---|---|---|---|---|---|
| S-001 | Durée d'un rendez-vous par défaut | 60 minutes | [P] | Durée habituelle d'un cours particulier et d'une séance de coaching (premiers publics, décision 13.6) ; avis PO du 2026-12-14 | 003, 010 | sans objet |
| S-002 | Durées proposées au choix | 15, 30, 45, 60, 90, 120 minutes | [P] | Avis PO du 2026-12-14 | 003, 010 | sans objet |
| S-003 | Délai minimal avant de pouvoir réserver | 4 heures | [P] | Avis PO du 2026-12-14 ; pratique de référence : Calendly, aide « How to fine-tune your availability settings » (exemple d'un préavis de 4 h) [R2] | 003, 014, 021-z | sans objet |
| S-004 | Horizon de réservation | 30 jours glissants | [P] | Avis PO du 2026-12-14 ; raison : pas de congés ni de jours bloqués en V1 (`docs/architecture.md`, 13.4) | 003, 014 | sans objet |
| S-005 | Heures des rappels | 24 h avant et 60 min avant ; un rappel dont l'heure est passée n'est pas envoyé | [P] | Décision du porteur 17.6 (`docs/decisions.md`) ; `docs/architecture.md`, 6.1 | 004, 021-c | sans objet |
| S-006 | Fenêtre d'accès à la visio | de 15 min avant le début à 30 min après la fin | [P] | `docs/architecture.md`, 6.1 ; validé par le PO le 2026-12-14 | 004, 022-b | sans objet |
| S-007 | Place du lien « Votre rendez-vous » (C4) dans le rappel | dans le texte du message, pas en bouton ; rappels à 2 ou 3 boutons au plus | [F] | Meta, « Template components » : au-delà de trois boutons, deux seulement sont montrés, les autres derrière « See all options » [R3] | 021-c, 021-e, 022-d ; ADR 004 | sans objet |
| S-008 | Messages libres reçus au numéro WhatsApp | trace de l'événement seulement, jamais le texte ; pas de réponse automatique ; rappels qui préviennent que le numéro ne lit pas les messages | [P] | Avis PO du 2026-12-14 ; appuis : loi 09-08, article 3 (données adéquates, pertinentes et non excessives) [R6, non relu mot à mot] ; Meta, messages de service payants depuis le 2026-10-01 [R4] | 021-c, 021-d | sans objet |
| S-009 | Métier dans le profil | facultatif, texte libre | [P] | Principe « pas de métier privilégié » (décision 4) et règle « prêt en deux minutes » | 009 | sans objet |
| S-010 | Nombres affichés (clients, historique) | ce mois-ci, le mois dernier, depuis le début ; à venir, passés, annulés (par le client ou le professionnel) | [P] | Décisions 9 et 16.6 ; avis PO du 2026-12-14 | 019 | sans objet |
| S-011 | Propositions prêtes à cocher (créneaux) | semaine en journée (lun.–ven., 9–12 h et 14–18 h) ; semaine le soir (lun.–ven., 18–21 h) ; samedi matin (9–13 h) | [P] | Avis PO du 2026-12-14 (cours après l'école, clients qui travaillent) | 010 | sans objet |
| S-012 | Premier jour de la semaine | lundi | [P] | Avis PO du 2026-12-14, à confirmer par le designer | 010 | sans objet |
| S-013 | Suppression du compte (appli Android) | possible depuis l'appli et depuis un lien web ; les données liées au compte sont supprimées ; un gel ne compte pas | [F] | Google Play, « Understanding Google Play's app account deletion requirements » [R1b] ; règle « User Data » [R1a] | 026 (et ticket « Votre compte » si question 4 acceptée) | sans objet |
| S-014 | Information au moment de la collecte (formulaire de réservation) | responsable, finalités, destinataires, droits d'accès, de rectification et d'opposition, numéro de récépissé CNDP | [F] | CNDP, « Conformité des sites web » [R5] | 015 (et page de confidentialité si question 3 acceptée) | sans objet |
| S-015 | Politique de confidentialité | obligatoire pour toute appli du Play Store : lien dans la console et dans l'appli ; page publique, pas un PDF ; contact et règles de conservation et de suppression | [F] | Google Play, règle « User Data » [R1a] ; pour « Continuer avec Google » : Google, « brand verification » [R7] | 026, 028 (et page de confidentialité si question 3 acceptée) | sans objet |
| S-016 | Droits des personnes (loi 09-08) | accès (art. 7) ; rectification, mise à jour, effacement, gratuits, sous dix jours francs (art. 8) ; opposition (art. 9) ; refus puni de 20 000 à 200 000 DH | [F] | Loi 09-08, texte publié par la CNDP [R6], lu par extraits le 2026-12-14 | questions 3 et 4 ; 019, 020, 027-b | sans objet |

## Références complètes
- [R1a] Google Play Console Help, « User Data » (politique de confidentialité, suppression de compte) — https://support.google.com/googleplay/android-developer/answer/10144311?hl=en — lu le 2026-12-14.
- [R1b] Google Play Console Help, « Understanding Google Play's app account deletion requirements » — https://support.google.com/googleplay/android-developer/answer/13327111?hl=en — lu le 2026-12-14.
- [R2] Calendly Help Center, « How to fine-tune your availability settings » — https://help.calendly.com/hc/en-us/articles/1500004754122 — consulté par recherche le 2026-12-14.
- [R3] Meta for Developers, WhatsApp Business Platform, « Template components » — https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/components — extrait lu le 2026-12-14.
- [R4] Meta for Developers, « Upcoming pricing updates for Meta Business Agent, service and utility messages » — https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/non-template-messages — lu le 2026-12-14 (une autre page de Meta évoque une part gratuite mensuelle : à revérifier si une réponse automatique est un jour envisagée).
- [R5] CNDP, « Conformité des sites web » — https://www.cndp.ma/conformite-des-sites-web/ — lu le 2026-12-14.
- [R6] Loi n° 09-08 relative à la protection des personnes physiques à l'égard du traitement des données à caractère personnel (dahir n° 1-09-15 du 18 février 2009, BO n° 5714 du 5 mars 2009), version publiée par la CNDP — https://www.cndp.ma/wp-content/uploads/2023/11/Loi-09-08-Fr.pdf — articles 7, 8, 9 et sanctions lus par extraits le 2026-12-14 ; article 3 non relu mot à mot.
- [R7] Google for Developers, « Submit for brand verification » — https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification ; Google Cloud Help, « Verification requirements » — https://support.google.com/cloud/answer/13464321?hl=en — consultés par recherche le 2026-12-14, à relire en entier au ticket 013 ou 028.

## Historique
- 2026-12-14 — création du registre (PO) : lignes S-001 à S-016, issues de l'avis `docs/revues/2026-12-14-ordre-des-etapes-po.md`.
