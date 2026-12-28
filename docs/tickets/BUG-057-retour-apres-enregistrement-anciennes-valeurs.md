# BUG-057 — Après « Enregistrer », le retour du navigateur montre les anciennes valeurs, et un nouvel envoi les remet

- **Statut** : à corriger
- **Gravité** : majeure (des valeurs enregistrées sont remplacées par les anciennes, avec le message de réussite ; il faut faire « retour » puis « Enregistrer »)
- **Trouvé le** : 28/12/2026, par le développeur puis la QA du BUG-056
- **Tickets liés** : 034 (P11), 020 (« Vos créneaux » depuis les Réglages), BUG-056 (indépendant : même résultat sans sa correction, mesuré par le développeur)
- **Branche** : `fix/BUG-057-retour-apres-enregistrement`

## Étapes pour reproduire
1. Réglages → « Votre compte ». Remplacer « Professionnel e2e » par « Nadia Tazi », puis « Enregistrer » : retour aux Réglages, message de réussite.
2. Faire « retour » (navigateur ou téléphone).
3. Changer seulement le métier, puis « Enregistrer ».

## Attendu
Au retour, le champ montre « Nadia Tazi ». L'étape 3 ne change que le métier.

## Obtenu
Reproduit sur un site construit, pas sur un appareil réel.

| Écran | Au retour | Après un nouvel « Enregistrer » | Navigateurs |
|---|---|---|---|
| P11, nom | ancien nom | **ancien nom enregistré**, message de réussite | les quatre |
| P11, métier seul changé | ancien nom | nouveau métier, **ancien nom** | les quatre |
| « Vos créneaux » (Réglages), début passé de 9 h à 9 h 15 | 9 h | **9 h enregistré** | Chromium (téléphone, ordinateur), WebKit téléphone |

- Sans nouvel envoi, rien n'est perdu : la base garde les nouvelles valeurs.
- Recharger la page, ou rouvrir « Votre compte » par le lien des Réglages, montre la bonne valeur.
- Même résultat si « Votre compte » est ouvert directement par son adresse.

**Risque réel** : le retour est un geste courant, surtout sur téléphone (« j'ai oublié le métier »). L'ancienne valeur est visible, mais rien ne la signale. Le nom et les créneaux sont vus par les clients : un créneau fermé peut être rouvert à la réservation.

## Cause
Établie pour P11. Au retour, Next.js réaffiche la page gardée en mémoire dans le navigateur, sans rien demander au serveur (aucune requête relevée) : le formulaire repart des valeurs d'avant l'enregistrement. `saveAccountAction` (`reglages/compte/actions.ts`) redirige sans déclarer la page périmée. Le serveur compare ensuite l'envoi à la base, y voit un changement et l'enregistre.

Même construction dans `creneaux/actions.ts` ; cause probable, non prouvée. Le thème appelle déjà `revalidatePath`.

## Piste
Dans `saveAccountAction`, avant la redirection : `revalidatePath` sur « Votre compte ».

Essayé puis retiré, quatre navigateurs : au retour, la page est redemandée au serveur et montre « Nadia Tazi » ; changer le métier garde le nouveau nom. Faire de même pour « Vos créneaux » (non essayé), et vérifier P2, P3 de la mise en route et « Connexion par WhatsApp », qui redirigent aussi sans `revalidatePath`.

Tests à écrire, rouges avant la correction : pour P11 et « Vos créneaux », enregistrer, `page.goBack()`, vérifier la nouvelle valeur, puis enregistrer un autre champ et lire la base. Taille : XS à S.

Non couvert par cette piste : deux onglets ou deux appareils ouverts en même temps ; le dernier envoi l'emporte.

## Correction

## Tests

## Comment tester
- Test ciblé : `pnpm test:e2e votre-compte reglages`
- Sur l'appareil de test : les trois étapes ci-dessus, avec le geste de retour du téléphone.

## Fichiers modifiés

## Revue + QA
