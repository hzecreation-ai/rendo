# Maquette — A1 à A4 Administration (tickets 059-k à 059-n)

*Version 1 du 2026-12-28, rédigée par le designer. Statut : **à valider par le porteur**. Textes : fixés par le product-owner (`docs/revues/2026-12-28-admin-abonnement-po.md`, partie 7), sauf les textes manquants de la partie 9.*
*Planche : `a1-a4-administration.html`. Sources : décision 57 ; `docs/besoins.md` partie 10 (US-A1 à US-A10) ; ADR 010 ; `docs/architecture.md` 7.3 ; `docs/design/identite-du-produit.md`.*

---

## 1. Problème
Une fois par jour ou moins, le porteur ouvre l'administration pour répondre à deux questions : « qui dois-je relancer ? » et « ce virement, je le note où ? ». Une erreur de durée ou de date ferme les réservations d'un professionnel qui a payé, ou offre un an par mégarde. Il est surtout sur ordinateur, parfois sur son téléphone quand on lui remet des espèces.

## 2. Proposition
- **Habillage** : identité du produit (crème et prune), français seul. En-tête avec deux liens (liste, journal) et « Se déconnecter ». Pas de lien de langue, pas de thème.
- **A1** : un seul champ, le code à 6 chiffres. Mise en place en deux temps : relier l'application (lien ou clé à recopier) et vérifier un code, puis noter les codes de secours.
- **A2** : l'état de l'abonnement en tête, un champ de recherche, une liste. Chaque ligne : nom, état (icône et mot), échéance, et la date de suspension pendant la grâce.
- **A3** : la situation et les actions en haut ; l'historique, les coordonnées et les compteurs dessous.
- **Chaque action a son écran** : le nom du professionnel en lien de retour, l'effet écrit avant le bouton, un seul bouton plein.
- **A4** : lecture seule, le plus récent en premier.

## 3. Justification
- **L'ordre de la liste remplace un filtre** : ceux en grâce sont en haut, avec leur date de suspension.
- **Aperçu « avant → après » juste au-dessus du bouton** : c'est là qu'une erreur de durée ou de date se voit. Même phrase pour le paiement et la prolongation.
- **Un écran par action, pas de fenêtre superposée** : marche sans JavaScript, au clavier et au téléphone ; le lien de retour suffit pour renoncer, donc pas de texte « Fermer » à ajouter.
- **Framboise pour ce qui retire** (annuler une ligne, suspendre), prune pour ce qui donne. Sur la fiche, « Suspendre » reste à contour ; il n'est plein qu'à la confirmation.
- **Étiquettes** : vert, orangé et gris existants. Les trois états gris (impayé, à la main, en suppression) se distinguent par leur mot et leur icône.
- **`msg-warning`** : variante nouvelle de l'encadré, avec les jetons `--color-pending` et `--color-pending-bg` existants. Aucune couleur ajoutée.

## 4. Action principale (une seule)
| Écran | Action |
|---|---|
| A1 | Continuer |
| A2 | Ouvrir un professionnel (la ligne ; aucun bouton plein) |
| A3 | Noter un paiement |
| Paiement / annulation / prolongation / suspension / réactivation | Enregistrer le paiement / Oui, annuler la ligne / Prolonger jusqu'au {date} / Oui, suspendre / Réactiver |
| A4 | aucune |

## 5. États
| État | Ce qu'on voit | Planche (`id`) |
|---|---|---|
| A1 code, code faux | Champ ; erreur sous le champ | `a1-code-ordi`, `a1-code-erreur-tel` |
| A1 mise en place, codes de secours | Clé à recopier ; huit codes, montrés une fois | `a1-mise-en-place-ordi`, `a1-codes-secours-tel` |
| A2 normal | Liste ordonnée | `a2-liste-ordi`, `a2-liste-tel` |
| A2 abonnement pas ouvert | Encadré avec ce qui manque ; « Pas encore ouvert », sans échéance | `a2-pas-ouvert-ordi` |
| A2 vide, sans résultat | Phrase dans une carte ; pas de recherche si la liste est vide | `a2-vide-tel`, `a2-sans-resultat-tel` |
| Erreur de chargement, hors ligne (A2, A3, A4) | Encadré commun et « Réessayer » | `a2-erreur-tel` |
| 320 px, nom très long ; 200 % | Retour à la ligne, rien de coupé | `a2-320-tel`, `a2-200-tel`, `a3-paiement-200-tel` |
| A3 en grâce, e-mail non parti | Suspension datée ; encadré d'erreur | `a3-fiche-ordi` |
| A3 actif, ligne annulée | Ligne barrée, « Annulé », date, motif | `a3-fiche-tel` |
| A3 suspendu à la main | « Réactiver » à la place de « Suspendre » ; « Prolonger » absent | `a3-suspendu-main-tel` |
| A3 en suppression | Aucun bouton | `a3-suppression-tel` |
| A3 pas encore ouvert | « Suspendre » seulement | `a3-pas-ouvert-tel` |
| Paiement | Aperçu ; cas noté tard ; erreurs ; compte suspendu à la main | `a3-paiement-ordi`, `a3-paiement-tel`, `a3-paiement-erreurs-tel`, `a3-paiement-suspendu-main-tel` |
| Annuler, prolonger, suspendre, réactiver | Effet, motif, bouton | `a3-annuler-ligne-tel`, `a3-prolonger-tel`, `a3-suspendre-tel`, `a3-reactiver-tel` |
| A4 | Liste | `a4-journal-ordi`, `a4-journal-tel` |
| Chargement | L'écran d'avant reste, fine barre en haut (`indicateur-de-chargement.md`) | non dessiné |
| Pendant l'enregistrement | « Enregistrement… », bouton occupé | non dessiné |
| Code de plus de 15 minutes | A1, puis retour au formulaire, saisie gardée | comme `a1-code-ordi` |
| Situation changée depuis l'affichage | Nouvelle situation et encadré, rien d'enregistré (texte T15) | non dessiné |

## 6. Clavier et lecteur d'écran
- Ordre : en-tête, retour, titre, situation, actions, historique, coordonnées, compteurs. Au téléphone, le bouton principal est affiché en bas ; dans le code, il suit la situation.
- Une ligne de A2 est un seul lien, dont le nom contient le nom, l'état et l'échéance.
- Résultats de recherche annoncés (`role="status"`). Aperçu en `aria-live="polite"`.
- Durée et moyen : boutons radio dans un `fieldset`. Erreurs reliées au champ (`aria-describedby`, `aria-invalid`), focus sur le premier champ refusé.
- Ligne annulée : le mot « Annulé » est lu avant la ligne ; le barré seul ne se lit pas.
- Noms en arabe dans un `<bdi>`.

## 7. Mode sombre, police, petit écran
- `color-scheme: light`, comme le reste du produit.
- 200 % : une colonne, choix l'un sous l'autre, barre du bas non fixée, tableau des compteurs en lignes. 320 px : aucun défilement horizontal.
- Zones à toucher de 48 px au moins.

## 8. Critères d'acceptation (en plus de ceux des tickets)
1. Un seul bouton plein par écran ; aucun sur A2 ni A4.
2. L'état porte toujours une icône et un mot ; chaque état a une icône différente des autres états de même couleur.
3. L'échéance n'apparaît pas pour « Pas encore ouvert » ni « En suppression ».
4. L'aperçu est visible avant le bouton dans l'ordre du code ; il disparaît si la date ou le nombre de jours n'est pas valable.
5. « Annuler cette ligne » n'apparaît que sur une ligne au plus.
6. Renoncer à une action par le lien de retour n'enregistre rien.
7. À 375 et 320 px, et à 200 % : aucun texte coupé, aucun défilement horizontal, avec un nom de 60 caractères et un motif très long.
8. axe sans violation critique ou sérieuse sur chaque écran.

## 9. Textes manquants, à fixer par le product-owner
Ils sont marqués en jaune sur la planche.

| N° | Où | Ce qu'il faut |
|---|---|---|
| T1 | Onglets | Titre d'onglet de A1, A2, A3, A4 |
| T2 | En-tête, A4 | Nom du journal (lien et titre) |
| T3 | A1 | Où trouver le code |
| T4 | A1 | Lien vers le code de secours, étiquette de son champ, erreur |
| T5 | A1 | Champ vide ; trop d'essais (les textes communs parlent d'un code « reçu ») |
| T6 | A1 | Mise en place : titre, consigne, lien vers l'application |
| T7 | A1 | Codes de secours : titre, « montrés une seule fois » |
| T8 | A1 | Second facteur absent et mise en place non permise |
| T9 | A3 | Étiquettes « métier » et « date de création » |
| T10 | A3 | Titre de l'historique ; historique vide ; mots pour une suspension et une réactivation passées |
| T11 | Prolonger | Erreur : nombre de jours hors de 1 à 365 |
| T12 | A2 | Mots de `{fields}` : date d'ouverture, prix au mois, prix à l'année, consignes en français, en arabe |
| T13 | Réactiver | Effet quand les réservations rouvrent |
| T14 | A4 | Un mot par genre d'action (accès ouvert, code refusé, second facteur posé, paiement noté…) ; journal vide ; passage à la page suivante |
| T15 | Actions | Situation changée depuis l'affichage (059-m, CA9) ; code redemandé après 15 minutes |

Proposés en réemploi, à confirmer : « Saisissez votre code », « Code à 6 chiffres », « Continuer », « Vérification… », « Ce code ne correspond pas… » (`authCode`) ; « Vos changements sont enregistrés. » et son échec (`proAccount`) ; « Adresse e-mail », « Numéro WhatsApp » ; « Ce mois-ci », « Depuis le début » (`proClients`) ; « Menu principal », « Se déconnecter », « Langue ».

À préciser : `admin.record.emailFailed` contient `{email}`. J'y ai mis l'objet de l'e-mail, pas l'adresse.

## 10. Points pour l'équipe
- **Architecte** : l'architecture 7.3 nomme l'action de A1 « Valider » ; nos principes écartent ce mot, la planche dit « Continuer ».
- **Architecte** : le titre de groupe « Autres actions » (7.3) n'est pas repris : les actions secondaires se distinguent déjà par leur contour.

## 11. Ce qui n'a pas pu être vérifié
- La planche n'a été ouverte dans aucun navigateur : rendu, largeurs et absence de débordement restent à contrôler.
- Le lien `otpauth://` sur un vrai téléphone.

## Historique
- 2026-12-28 — création (designer).
