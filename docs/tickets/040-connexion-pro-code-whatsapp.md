# Ticket 040 — Le professionnel prouve son numéro et se connecte aussi par WhatsApp (fiche parent)

- **Statut** : à faire
- **Besoins** : décisions 33, 34 et 35 du porteur (2026-12-15), qui complètent la décision 17.7 ; périmètre point 1 (prêt en deux minutes) ; règle de conception 3 (un écran, une action principale) ; architecture parties 5.2, 7.2 (P1, P2, P9), 8.1, 8.4, 9 ; avis du PO `docs/revues/2026-12-15-decision-34-identifiants-po.md`
- **ADR** : 005 (compléments 1 et 2 du 2026-12-15), 004 (modèle `code_connexion`, coût), 007 (identité du produit sur P1)

*Ce fichier était le ticket 040 (taille M). Le 2026-12-15, l'architecte l'a transformé en fiche parent après les décisions 34 et 35 : le travail ne tenait plus dans une journée. Les critères d'acceptation sont répartis dans les sous-tickets ; l'historique des décisions est gardé ci-dessous.*

## Besoin (porteur)
« faut aussi penser au numéro de téléphone aussi, pas que le mail non ? » puis « Oui, à l'étape 9 » (décision 33). « pendant la création de compte, les 2 info sont obligatoires ! email et tel au moins pour le professionnel […] une fois ces 2 info renseignées dans le compte pro/client, le user peut se connecter à ce moment-là via son mail ou tel, aucune différence. email et tel uniques » (décision 34). « Oui, les 3 » (décision 35 : numéro demandé dès maintenant sur P2 sans code, vérifié par un code WhatsApp à l'étape 9 ; mobiles marocains seulement ; rien n'est rattaché par un numéro non vérifié).

## Ce que tu pourras faire à la fin
Comme professionnel : en créant ton compte, tu reçois un code sur WhatsApp qui confirme ton numéro, juste après l'avoir tapé sur « Votre profil ». Ensuite, sur la page de connexion, tu entres comme tu veux : avec Google, un code par e-mail, ou un code reçu sur WhatsApp ; c'est toujours le même compte. Dans les Réglages, tu peux changer de numéro (avec un code sur le nouveau). Jamais de SMS. Chaque code coûte environ 0,23 DH.

## Découpage
| Sous-ticket | Contenu | Ce qui change pour l'utilisateur | Taille | Statut |
|---|---|---|---|---|
| 040-a | Le numéro est prouvé par un code WhatsApp sur P2 (second temps de l'écran) ; comptes qui n'ont qu'un numéro déclaré renvoyés sur P2 pour le prouver ; « la preuve l'emporte » ; plafond global de codes | rien (caché) | M | terminé, PR #102 |
| 040-b | P1 : « Recevoir plutôt un code sur WhatsApp » ; un numéro prouvé ouvre son compte ; numéro inconnu → compte neuf → P2 demande et prouve l'adresse e-mail | rien (caché) | M | terminé, PR #104 |
| 040-c | Réglages : « Connexion par WhatsApp », changer de numéro avec un code sur le nouveau | rien (caché) | S | terminé, PR #103 |
| 040-y | Retouches demandées par le PO (numéro par paires, icône « œil barré », barre du bas) et tests avec l'interrupteur allumé (ajouté le 2026-12-24, architecte ; tiré du 040-z, sans compte) | rien (caché) | S | terminé, PR #126 |
| 040-z | **Rendre visible** : interrupteur allumé en recette, essai réel sur le téléphone du porteur, chronométrage | la preuve du numéro et la connexion par WhatsApp apparaissent | S | à faire |

## Comment la fonction reste cachée
- Interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` (variable d'environnement, faux par défaut, comme `CLIENT_ACCOUNT_VISIBLE`). Faux : P2 se comporte comme au ticket 009 (numéro déclaré sans code) ; P1 n'affiche pas le lien WhatsApp ; l'entrée « Connexion par WhatsApp » des Réglages est absente ; les routes serveur correspondantes refusent. Vrai : tout ce que décrivent 040-a à 040-c. Tests des deux positions dans chaque sous-ticket.
- La fonction pure `getProOnboardingStep` (ticket 009) reçoit `isPhoneProofRequired` = valeur de l'interrupteur.
- En production (ticket 028), l'interrupteur est **vrai dès l'ouverture** : aucun vrai professionnel n'a jamais un numéro seulement déclaré.

## Décisions communes à tous les sous-tickets
- 2026-12-15, porteur (décision 33) : le professionnel peut aussi se connecter par un code reçu sur WhatsApp, à l'étape 9, en réutilisant la connexion du client ; Google et l'e-mail restent ; 008 ne change pas.
- 2026-12-15, architecte : placé **après 027-a** pour le mécanisme du code ; le modèle `code_connexion` est accepté et l'envoi réel branché par 027-z, d'où 040-z après 027-z.
- 2026-12-15, architecte : mobiles marocains seulement pour le professionnel ; compteurs de débit par numéro communs avec C6 ; coût ≈ 0,23 DH par code (0,023 USD, ADR 004).
- 2026-12-15, porteur (décision 34) : e-mail et numéro obligatoires pour le professionnel, équivalents pour se connecter, uniques. **Remplace** la règle de rattachement proposée le même jour par l'architecte (numéro relié plus tard depuis les Réglages, compte neuf sans adresse) et tranche la question « un seul compte ».
- 2026-12-15, PO (décision 34 ; avis `docs/revues/2026-12-15-decision-34-identifiants-po.md`) : un identifiant n'ouvre un compte que s'il est **prouvé** ; le numéro de P2 est prouvé par un code WhatsApp au moment de la saisie ; un compte créé plus tôt avec un numéro seulement déclaré le prouve une fois, à la connexion suivante ; un professionnel entré par WhatsApp donne et prouve son adresse sur P2 ; les Réglages servent à **changer** de numéro ; identifiant pris → refus sans dire à qui ; un numéro seulement déclaré ailleurs ne bloque pas celui qui le prouve ; l'aide `proLogin.existingEmailHint` est inutile ; numéro **obligatoire** sur la page « confidentialité » ; chronométrage sur les deux chemins.
- 2026-12-15, porteur (décision 35) : les trois propositions par défaut du PO acceptées (« Oui, les 3 »).
- 2026-12-15, architecte (ADR 005, complément 2) :
  1. **Découpage** en quatre sous-tickets ci-dessus (le ticket M ne tenait plus : preuve sur P2, connexion sur P1 avec preuve de l'adresse, changement de numéro, essai réel).
  2. **Modèle de données** : rien de nouveau ici. Numéro prouvé = `User.phoneNumber` (toujours vérifié) ; numéro déclaré = `Professional.declaredPhoneE164` (ticket 009), effacé à la preuve ; adresse prouvée = `User.email` avec `emailVerified`.
  3. **Fonctions partagées**, écrites par la fiche 027 et reprises telles quelles : `attachProvenPhone` (027-d : contrôle « déjà pris » avant l'envoi, envoi, vérification avec `updatePhoneNumber: true`, traduction des erreurs) et `attachProvenEmail` (027-e : changement d'adresse par code du plugin « code par e-mail », `changeEmail.enabled`). Normalisation `parseProMobile` et `getProOnboardingStep` : ticket 009.
  4. **Pas de fusion** de deux comptes. Cas rare : une personne qui a déjà un compte client par son numéro et s'inscrit comme professionnel avec une **autre** adresse voit son numéro refusé sur P2 ; elle peut entrer par WhatsApp sur P1 (même compte) ou supprimer son compte client (027-c). Texte du refus à fixer par le PO (040-a).
  5. **Ordre** : 040-a, puis 040-b et 040-c (qui peuvent aller ensemble : P1 et P9 sont des écrans différents), puis 040-z.

- 2026-12-19, architecte (maquettes de l'étape 9 ; avis `docs/revues/2026-12-19-maquettes-etape-9-architecte.md`) : (1) **plafond général** ramené de 300 à **50 codes par 24 h** (réglage `WA_AUTH_DAILY_CAP`), écrit au 027-a, car la limite de Meta (250 destinataires par 24 h) est partagée avec les rappels ; limites par adresse IP 10 / 15 min et 50 / 24 h ; (2) nom et métier enregistrés avant le code sur P2 : validé, sans écrire `declaredPhoneE164` (040-a) ; (3) `/pro/reglages/whatsapp` confirmé (040-c) ; (4) **040-z** complète la page « Confidentialité » : Meta reçoit aussi le numéro du professionnel quand un code lui est envoyé (texte du PO). Ordre inchangé.
- 2026-12-19, architecte (questions du PO, avis du 2026-12-19, points 3.3 et 3.6 ; détail dans la fiche 040-a) : (1) **plafond général atteint sur P2** : le professionnel neuf continue avec un numéro déclaré (comportement du ticket 009) et le prouve par le CA5 de 040-a dès que le plafond se libère ; entrée `isPhoneProofPaused` ajoutée à `getProOnboardingStep` ; texte `proProfile.codesPausedContinue` retenu. (2) **Client devenu professionnel avec une autre adresse** : cas accepté sans code nouveau ni fusion ; la sortie « entrer par WhatsApp sur P1 » du point 4 ci-dessus est **retirée** (elle ne marche pas) ; chemin qui marche : supprimer le compte client, puis reprendre P2 (les rendez-vous se rattachent à la preuve du numéro). **040-z** essaie à la main ces deux cas (plafond abaissé en recette par `WA_AUTH_DAILY_CAP`, et le chemin du client devenu professionnel).

## Points à relire par un professionnel (domaine sensible)
Sans objet (domaine « courant »). Rappel : un numéro tapé de travers ne doit jamais donner accès à l'agenda ni aux clients d'un professionnel (thérapeutes : données qui peuvent révéler un état de santé).
