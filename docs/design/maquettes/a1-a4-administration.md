# Maquette — A1 à A4 Administration (tickets 059-k à 059-n)

*Version 1 du 2026-12-28, rédigée par le designer. Statut : **validé par le porteur le 2026-12-28** (décision 58). Textes : fixés par le product-owner (`docs/revues/2026-12-28-admin-abonnement-po.md`, partie 7).*
*Version 2 du 2026-12-28 : les deux formules (décision 59), partie 5 bis. Statut de cette partie : **validé par le porteur le 2026-12-28** (décision 60). Textes : `docs/revues/2026-12-28-deux-formules-po.md`, partie 6.*
*Planche : `a1-a4-administration.html`. Sources : décisions 57 et 59 ; `docs/besoins.md` partie 10 (US-A1 à US-A10) ; ADR 010 ; `docs/architecture.md` 7.3 ; `docs/design/identite-du-produit.md`.*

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
| Activer la visio *(nouveau)* | Activer la visio jusqu'au {date} |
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
| A3 pas encore ouvert | « Suspendre » seulement ; au téléphone, la notice vient après le bouton, comme sur ordinateur (PO, recette du 059-n) | `a3-pas-ouvert-tel` |
| Paiement | Aperçu ; cas noté tard ; erreurs ; compte suspendu à la main | `a3-paiement-ordi`, `a3-paiement-tel`, `a3-paiement-erreurs-tel`, `a3-paiement-suspendu-main-tel` |
| Annuler, prolonger, suspendre, réactiver | Effet, motif, bouton | `a3-annuler-ligne-tel`, `a3-prolonger-tel`, `a3-suspendre-tel`, `a3-reactiver-tel` |
| A4 | Liste | `a4-journal-ordi`, `a4-journal-tel` |
| Chargement | L'écran d'avant reste, fine barre en haut (`indicateur-de-chargement.md`) | non dessiné |
| Pendant l'enregistrement | « Enregistrement… », bouton occupé | non dessiné |
| Code de plus de 15 minutes | A1, puis retour au formulaire, saisie gardée | comme `a1-code-ordi` |
| Situation changée depuis l'affichage | Nouvelle situation et encadré, rien d'enregistré (`admin.error.changed`) | non dessiné |

## 5 bis. Nouveau (décision 59) : les deux formules — validé (décision 60)
**Problème.** Se tromper de formule coupe la visio d'un professionnel qui l'a payée. Et un professionnel sans visio peut la demander avant son prochain paiement.

**Proposition**
- **Liste et fiche** : la formule est un texte sous l'échéance, pas une étiquette de plus. L'étiquette reste réservée à l'état.
- **Noter un paiement** : « Formule » vient en premier. Rien n'est coché d'avance. Le montant reste vide et l'aperçu absent tant que formule et durée ne sont pas choisies.
- **Aperçu** : la formule qui en résulte, sous l'échéance. Si la visio ferme aussitôt, un avertissement juste avant le bouton, sans seconde confirmation.
- **Activer la visio** : action secondaire de la fiche, puis un écran comme « Prolonger ». Le bouton porte la date de fin.

| État | Ce qu'on voit | Planche (`id`) |
|---|---|---|
| Liste | « Sans visio » ou « Avec visio » si un paiement a été noté | `a2-liste-ordi`, `a2-liste-tel` *(modifiés)* |
| Abonnement pas ouvert | Les quatre prix dans ce qui manque | `a2-pas-ouvert-ordi` *(modifié)* |
| Fiche sans visio | Ligne de formule, « Activer la visio » | `a3-fiche-tel` *(modifié)* |
| Fiche, visio activée | « Visio activée » en dernière ligne de l'historique | `a3-fiche-visio-activee-tel` *(nouveau)* |
| Fiche, essai ; changement déjà payé | « Visio comprise pendant l'essai » ; « … jusqu'au …, puis … » | `a3-fiche-essai-tel` *(nouveau)* |
| Fiche suspendue à la main | Formule affichée, pas d'activation | `a3-suspendu-main-tel` *(modifié)* |
| Paiement à l'arrivée | Rien de coché, montant vide | `a3-paiement-vide-tel` *(nouveau)* |
| Paiement rempli | Formule choisie, aperçu complété | `a3-paiement-ordi`, `-tel`, `-suspendu-main-tel`, `-200-tel` *(modifiés)* |
| La visio ferme aussitôt | Avertissement avant le bouton | `a3-paiement-visio-ferme-tel` *(nouveau)* |
| Sans visio payé pendant l'essai | Formule en deux temps, sans avertissement | `a3-paiement-puis-sans-visio-tel` *(nouveau)* |
| Choix oubliés | « Choisissez la formule. », « Choisissez la durée. », « Choisissez le moyen de paiement. » | `a3-paiement-erreurs-tel` *(modifié)* |
| Prolonger | Formule gardée, aucun choix | `a3-prolonger-tel` *(modifié)* |
| Activer la visio ; motif oublié | Effet, motif, bouton daté | `a3-activer-visio-ordi`, `a3-activer-visio-tel` *(nouveaux)* |
| Annuler une activation | Échéance inchangée, formule, avertissement | `a3-annuler-visio-tel` *(nouveau)* |
| Journal | « Paiement · 1 mois · sans visio », « Visio activée » | `a4-journal-ordi`, `a4-journal-tel` *(modifiés)* |

**Critères d'acceptation**
1. À l'arrivée sur « Noter un paiement », aucune formule, durée ni moyen n'est coché ; le montant est vide.
2. Changer la formule ou la durée refait l'aperçu et remet le montant au prix correspondant, sauf si le montant a été corrigé à la main : il n'est alors pas écrasé (059-m, CA2).
3. L'avertissement de fermeture n'apparaît que si la visio, ouverte aujourd'hui, ferme dès l'enregistrement.
4. « Activer la visio » est absent en grâce, en suspension, pendant l'essai sans paiement et quand toute la période est déjà avec visio.
5. Une fiche ou une ligne sans paiement valable ne montre aucune formule.
6. Aucun bouton ni lien « Couper la visio ».

**Textes fixés par le product-owner le 2026-12-28** : « Choisissez la durée. » et « Choisissez le moyen de paiement. » (`admin.payment.error.duration`, `.method`), sur `a3-paiement-erreurs-tel`.

**Confirmé par le product-owner le 2026-12-28**
- Aperçu d'une prolongation pendant l'essai : la planche reprend « Visio comprise pendant l'essai » (`admin.record.planTrial`).
- Journal d'une activation : « Sans visio → Avec visio », avec les noms existants, comme « Actif → Suspendu à la main ».

## 6. Clavier et lecteur d'écran
- Ordre : en-tête, retour, titre, situation, actions, historique, coordonnées, compteurs. Au téléphone, le bouton principal de la fiche est affiché en bas ; dans le code, il suit la situation.
- Une ligne de A2 est un seul lien, dont le nom contient le nom, l'état et l'échéance.
- Résultats de recherche annoncés (`role="status"`). Aperçu en `aria-live="polite"`.
- Durée et moyen : boutons radio dans un `fieldset`. Erreurs reliées au champ (`aria-describedby`, `aria-invalid`), focus sur le premier champ refusé.
- Ligne annulée : le mot « Annulé » est lu avant la ligne ; le barré seul ne se lit pas.
- Noms en arabe dans un `<bdi>`.

## 7. Mode sombre, police, petit écran
- `color-scheme: light`, comme le reste du produit.
- Téléphone, écrans d'action (noter un paiement, annuler une ligne, prolonger, suspendre, réactiver, activer la visio) : barre du bas **non fixée**, bouton juste sous l'aperçu et ses avertissements, pour qu'on les lise avant d'enregistrer (PO, recette du 059-m, 2026-12-28 ; remplace la barre du bas des planches de ces écrans). La fiche A3 garde sa barre fixée.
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

## 9. Textes
Les textes T1 à T15 ont été fixés par le product-owner le 2026-12-28 : avis `docs/revues/2026-12-28-admin-abonnement-po.md`, partie 7, avec leurs clés. La planche les reprend. Ceux des deux formules : partie 5 bis. Aucun ne manque.

Textes existants réemployés : confirmés par le product-owner (même partie). `{email}`, dans `admin.record.emailFailed`, est le nom court de l'e-mail (« début de la grâce »), ni son objet ni l'adresse.

L'historique (A3) et le journal (A4) disent ce qui a été fait (« Paiement · 1 mois · sans visio », « Prolongation · 7 jours », « Suspension »), pas le nom du bouton.

## 10. Points pour l'équipe
- **Architecte** : l'architecture 7.3 nomme l'action de A1 « Valider » ; nos principes écartent ce mot, la planche dit « Continuer » (confirmé par le product-owner).
- **Architecte** : le titre de groupe « Autres actions » (7.3) n'est pas repris : les actions secondaires se distinguent déjà par leur contour.

## 11. Ce qui n'a pas pu être vérifié
- La planche n'a été ouverte dans aucun navigateur : rendu, largeurs et absence de débordement restent à contrôler.
- Le lien `otpauth://` sur un vrai téléphone.

## Historique
- 2026-12-28 — création (designer).
- 2026-12-28 — textes T1 à T15 fixés et reportés sur la planche ; libellés de l'historique et du journal ; ligne de l'e-mail non envoyé (product-owner).
- 2026-12-28 — version 2 : deux formules (décision 59), partie 5 bis, à valider par le porteur (designer).
