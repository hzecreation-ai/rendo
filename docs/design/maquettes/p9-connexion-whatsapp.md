# Maquette — P9 complétée : sous-écran « Connexion par WhatsApp » (ticket 040-c)

*Version 1 du 2026-12-19, rédigée par le designer. Statut : **à valider par le porteur**. Textes : **proposés, à fixer par le product-owner** ; arabe à faire relire.*
*Planche : `p9-connexion-whatsapp.html`. Base validée : `p9-reglages.md` (étape 7 ; place réservée « Connexion par WhatsApp » dans « Préférences ») et `p11-votre-compte.md` (carte « Pour vous connecter »). Sources : ticket 040-c (CA1 à CA5, CA4 bis) ; décisions 33, 34 ; avis du PO R7, R15 ; `principes.md` 1, 3.*

---

## 1. Problème
Le numéro WhatsApp vérifié sert à se connecter. Si le professionnel **change de numéro ou de téléphone**, il doit pouvoir le remplacer lui-même, sans aide, en prouvant le nouveau. Changement rare : il ne doit pas encombrer les Réglages.

## 2. Proposition
- **Ligne dans P9**, à la place réservée dans « Préférences » (entre « Notifications » et « Confidentialité ») : icône de bulle, **« Connexion par WhatsApp »**, valeur **masquée** « +212 6•• •• •• 67 », chevron. Lien de l'espace par `ProgressLink`.
- **Sous-écran** `/pro/reglages/whatsapp` (adresse proposée), trois temps sur la même adresse :
  1. intro « Vous pouvez vous connecter avec un code reçu sur ce numéro. Vos clients ne le voient pas. », carte **« Numéro actuel »** (masqué), bouton à contour **« Changer de numéro »** ;
  2. **« Votre nouveau numéro WhatsApp »** (« +212 » fixe ; aide « Un mobile marocain, qui commence par 06 ou 07. Nous y enverrons un code. »), bouton plein **« Recevoir un code sur WhatsApp »**, lien **« Garder mon numéro »** ;
  3. code reçu sur le **nouveau** numéro (écrit en entier), « Continuer », « Recevoir un nouveau code », « Changer de numéro ».
- Réussite : retour à P9, message vert « Votre numéro est changé. Utilisez désormais le nouveau pour vous connecter. », ligne mise à jour.
- Téléphone : barre du haut avec flèche « Retour aux réglages » (comme les sous-écrans de P9). Ordinateur : menu de côté gardé, lien « Réglages » avec flèche au-dessus du titre.
- **Carte « Pour vous connecter » de P11** : le numéro gagne un lien **« Changer »** (lu « Changer de numéro WhatsApp ») vers ce sous-écran ; il y est masqué aussi. Tant que la vérification n'est pas allumée (local, recette), un numéro non vérifié porte l'étiquette **« Pas encore vérifié »**, sans bouton.
- Aucune mention de fuseau horaire.

## 3. Justification
- **Dans « Préférences »** : c'est la place gardée depuis l'étape 7 ; « Votre compte » (P11) montre déjà les identifiants, ce sous-écran est l'endroit unique où on les change.
- **Masqué** : un écran de bureau se regarde parfois par-dessus l'épaule ; le numéro complet n'est utile qu'au moment de le changer.
- **Bouton à contour au premier temps** : rien n'incite à changer ; on ne change qu'en le voulant.
- **L'ancien numéro reste actif tant que le nouveau n'est pas prouvé** : on ne peut pas se retrouver sans moyen de connexion.
- **Pas de « Retirer mon numéro »** : il est obligatoire (décision 34).
- **« Pas encore vérifié » sans bouton** : une fois la vérification allumée, un compte non vérifié est renvoyé sur P2 avant d'arriver ici (040-a, CA5) ; un bouton ne servirait jamais en production.

## 4. Action principale
Temps 1 : aucune pleine (« Changer de numéro » à contour). Temps 2 : **Recevoir un code sur WhatsApp**. Temps 3 : **Continuer**.

## 5. États
| État | Planche |
|---|---|
| Ligne dans P9 (ordinateur, Argile) | 1a |
| Numéro actuel, nouveau numéro, code, retour à P9 (téléphone) | 2a à 2d |
| Ordinateur, arabe, Nuit et safran | 3a |
| Même numéro que l'actuel, numéro pris, fixe ou étranger | 4a à 4c |
| Erreurs du code, trop de demandes, envoi impossible, hors ligne | mêmes que P2 et C6 |
| Carte P11 : vérifié avec « Changer » ; pas encore vérifié | 5a, 5b |
| Police à 200 %, 320 px arabe | 6a, 6b |

## 6. Clavier et lecteur d'écran
- Ligne de P9 : un lien lu « Connexion par WhatsApp, numéro finissant par 67 » (`proSettings.whatsAppLogin.valueLabel`) ; les points du masque ne sont pas lus.
- Au temps 2, focus dans le champ ; au temps 3, sur la phrase du code ; « Garder mon numéro » rend le focus au bouton « Changer de numéro ».
- Retour à P9 : message `role="status"` qui reçoit le focus.

## 7. Thème, mode sombre, police, petit écran
Thème du professionnel ; `color-scheme: light` ; à 200 %, titre sur deux lignes, icônes de ligne masquées (comme P9) ; à 320 px, rien ne déborde.

## 8. Critères d'acceptation (pour le développeur)
1. `PRO_WHATSAPP_LOGIN_VISIBLE` faux : ni la ligne dans P9, ni le lien « Changer » dans P11 ; l'adresse du sous-écran répond « introuvable ».
2. La ligne affiche le numéro vérifié masqué (indicatif, premier chiffre, deux derniers) ; lien par `ProgressLink`.
3. Nouveau numéro identique à l'actuel : `proSettings.whatsAppLogin.error.samePhone`, aucun code ; vérifié par un autre compte : `…error.phoneTaken`, aucun code ; non mobile marocain : `notMoroccanMobile`.
4. Code reçu sur le nouveau numéro : 6 chiffres, 5 min, 3 essais, compteurs communs (040-a).
5. Tant que le code n'est pas bon, l'ancien numéro ouvre toujours le compte ; après, seul le nouveau (test de connexion avec les deux).
6. Réussite : retour à P9, `…changed` en `role="status"` avec le focus ; aucun message n'est envoyé aux clients.
7. P11 : lien « Changer » vers le sous-écran ; numéro masqué ; `proAccount.login.unverified` seulement si le numéro n'est pas vérifié.
8. 320 px, 200 %, `fr`/`ar`, clavier seul, axe : comme `p9-reglages.md`.

## 9. Textes (proposés ; à fixer par le PO ; arabe à faire relire)
| Clé | Français | Arabe |
|---|---|---|
| `proSettings.whatsAppLogin.title` | Connexion par WhatsApp | الدخول عبر واتساب |
| `proSettings.whatsAppLogin.valueLabel` *(lu)* | numéro finissant par {last2} | رقم ينتهي بـ {last2} |
| `proSettings.whatsAppLogin.intro` | Vous pouvez vous connecter avec un code reçu sur ce numéro. Vos clients ne le voient pas. | يمكنكم الدخول برمز يصلكم على هذا الرقم. لا يراه زبائنكم. |
| `proSettings.whatsAppLogin.current` | Numéro actuel | الرقم الحالي |
| `proSettings.whatsAppLogin.change` | Changer de numéro | تغيير الرقم |
| `proSettings.whatsAppLogin.newLabel` | Votre nouveau numéro WhatsApp | رقمكم الجديد على واتساب |
| `proSettings.whatsAppLogin.newHint` | Un mobile marocain, qui commence par 06 ou 07. Nous y enverrons un code. | رقم هاتف محمول مغربي يبدأ بـ 06 أو 07. سنرسل إليه رمزًا. |
| `proSettings.whatsAppLogin.send` | Recevoir un code sur WhatsApp | تلقي رمز على واتساب |
| `proSettings.whatsAppLogin.keep` | Garder mon numéro | الإبقاء على رقمي |
| `proSettings.whatsAppLogin.changed` | Votre numéro est changé. Utilisez désormais le nouveau pour vous connecter. | تم تغيير رقمكم. استعملوا الرقم الجديد للدخول من الآن. |
| `proSettings.whatsAppLogin.error.samePhone` | C'est déjà votre numéro actuel. Indiquez le nouveau. | هذا هو رقمكم الحالي. أدخلوا الرقم الجديد. |
| `proSettings.whatsAppLogin.error.phoneTaken` | *(= `proProfile.error.phoneTaken`)* | |
| `proSettings.back` *(flèche)* | Retour aux réglages | العودة إلى الإعدادات |
| `proAccount.login.change` | Changer *(lu : « Changer de numéro WhatsApp »)* | تغيير |
| `proAccount.login.unverified` | Pas encore vérifié | لم يتم التحقق منه بعد |
| Codes : `sentToPhone`, `hint`, `codeLabel`, `resend`, `resent`, erreurs | *(= `proProfile.code.*` et `proLogin.*`)* | |

## 10. Points pour l'équipe
- **PO** : masquer aussi le numéro dans P11 (proposé, une seule façon de l'afficher) ; la carte P11 validée l'affichait en entier.
- **Architecte** : adresse `/pro/reglages/whatsapp` ; l'ancien numéro reste vérifié jusqu'au bon code ; les sessions ouvertes ne sont pas fermées.
- La ligne de P9 était annoncée « place réservée » dans `p9-reglages.md` : elle est remplie par cette maquette.

## 11. Non vérifié
Rendu sur un vrai téléphone ; arabe non relu.

## Historique
- 2026-12-19 — création (designer), étape 9.
