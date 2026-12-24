# Ticket 012-b — E-mails lisibles en arabe et texte propre à l'ajout d'adresse

- **Statut** : en cours
- **Taille** : S
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : 012
- **Dépendances** : 012-a
- **Besoins** : périmètre points 1 et 7 ; architecture partie 8.3 ; décision 34 ; recette PO du 027-e (19/12/2026)
- **Recette PO** : requise (texte de l'e-mail d'ajout d'adresse, sur dossier)
- **Branche** : `feature/012-b-emails-arabe-et-ajout-adresse`

## Besoin (porteur)
« En français et en arabe » (périmètre, point 7). Un e-mail arabe en texte simple s'affiche de gauche à droite dans plusieurs messageries.

## Objectif
Le vrai envoi porte une version HTML minimale, de droite à gauche en arabe ; le code envoyé pour **ajouter** une adresse a son propre texte, différent de celui de la connexion.

## Périmètre
1. `EmailMessage` reçoit `locale` (`fr` ou `ar`), rempli par tous les constructeurs d'e-mails.
2. `ResendEmailSender` envoie `text` (inchangé) et `html` : le texte échappé dans `<div dir="rtl" lang="ar">` ou `<div dir="ltr" lang="fr">`, retours à la ligne en `<br>`. Ni image, ni style distant, ni lien ajouté.
3. L'ajout d'une adresse à un compte existant prend `email.addEmailCode.*` au lieu de `email.loginCode.*`.

## Fichiers concernés
- `packages/integrations/src/email/email-sender.ts`, `resend-email-sender.ts` (créé par 012-a), leurs tests ; nouveau `email-html.ts` et son test
- `apps/web/src/auth/login-code-email.ts` et son test (`buildLoginCodeEmail(locale, to, code)`) ; constructeur voisin pour l'ajout d'adresse
- `apps/web/src/auth/attach-proven-email-services.ts` (seul endroit qui construit l'e-mail d'ajout) ; autres appelants à vérifier : `apps/web/src/auth/login-services.ts`, `apps/web/src/auth/server.ts`
- `packages/i18n/src/messages/fr/email.json` et `ar/email.json`

## Critères d'acceptation
- [ ] CA1 : tout e-mail envoyé porte sa langue ; HTML avec le bon `dir` et le bon `lang` ; texte simple toujours présent.
- [ ] CA2 : le texte est échappé (`<`, `>`, `&`, guillemets) avant d'entrer dans le HTML.
- [ ] CA3 : ajout d'adresse → sujet et corps `email.addEmailCode.*` ; connexion → `email.loginCode.*`, inchangé. Vérifié par le faux `EmailSender`, en `fr` et `ar`.
- [ ] CA4 : le service d'ajout sert à la fois « Mes rendez-vous » du client (027-e) et « Votre profil » du professionnel entré par WhatsApp (040-b) : le nouveau texte vaut pour les deux, un test par appelant.
- [ ] CA5 : les tests de bout en bout qui lisent le code dans le dossier du faux continuent de le trouver.
- [ ] CA6 : `pnpm check` et `pnpm test:e2e` verts.

## Tests attendus
Unitaires (HTML : échappement, langue, sens, retours à la ligne ; constructeurs d'e-mails) ; intégration de l'ajout d'adresse avec le faux ; contrôle existant des clés présentes en `fr` et `ar`.

## Sécurité
Échappement obligatoire. Rien de plus que le texte dans le HTML (ni image de suivi, ni adresse distante). Mêmes règles de journal que 012-a.

## Changement visible
Pas à l'écran. L'e-mail réel se verra au ticket 012, après l'ouverture du compte. Aucune capture du porteur ici ; joindre au ticket le rendu HTML fr et ar pour la recette PO sur dossier.

## Travail en parallèle
- Après 012-a (mêmes fichiers). `apps/web/src/auth/server.ts` aussi touché par 027-x : si 027-x est ouvert, le second fusionné reprend `develop`.
- `email.json` n'est touché par aucun autre ticket du lot.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [ ] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : caractères spéciaux
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)

## Textes exacts
Fixés par le PO le 19/12/2026 dans la fiche 027-e, « Recette PO », partie 2, **qui fait foi** (espaces insécables du français comprises) :

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `email.addEmailCode.subject` | Votre code pour ajouter cette adresse : {code} | رمز إضافة هذا البريد الإلكتروني: {code} | ☑ |
| `email.addEmailCode.body` | Bonjour,⏎Voici votre code pour ajouter cette adresse e-mail à votre compte {product} : {code}⏎Il est valable 5 minutes.⏎Ne communiquez ce code à personne.⏎Si vous n'avez rien demandé, ignorez ce message : cette adresse ne sera pas ajoutée. | مرحبًا،⏎هذا هو رمز إضافة هذا البريد الإلكتروني إلى حسابكم في {product}: {code}⏎الرمز صالح لمدة 5 دقائق.⏎لا تشاركوا هذا الرمز مع أي شخص.⏎إذا لم تطلبوا أي شيء، تجاهلوا هذه الرسالة: لن يُضاف هذا البريد الإلكتروني. | ☑ |

`⏎` = retour à la ligne ; `{product}` rempli comme pour `email.loginCode.body`. Aucun autre texte à écrire : le HTML porte seulement ce texte.

**Nom d'expéditeur** (fixé par le PO le 2026-12-24) : **`Rendo`**, le même en `fr` et en `ar`. Il se saisit dans le réglage `EMAIL_FROM` (`Rendo <adresse>`), jamais dans les fichiers de traduction.

## Hors périmètre
- Compte, clé et essai réel (012). Mise en forme graphique de l'e-mail. Tout autre e-mail.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-24, architecte : ce ticket reprend la réserve de la recette PO du 027-e, jusque-là reportée au 027-z. L'arabe reste dans la relecture par une personne de langue maternelle (décision 55, faite au 027-z) ; elle ne bloque pas cette fusion.
- 2026-12-24, PO : nom d'expéditeur « Rendo », sans ajout (« équipe », « ne pas répondre »), dans les deux langues : un seul réglage, et le nom reste en lettres latines hors des pages arabes (décision 29). Les textes `email.addEmailCode.*` du 19/12/2026 sont complets et conviennent aux deux usages du CA4 : « votre compte » vaut pour le client comme pour le professionnel. Rien à ajouter.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
