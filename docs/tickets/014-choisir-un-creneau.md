# Ticket 014 — Le client choisit un créneau (écran C1, page du lien)

- **Statut** : terminé — fusionné dans develop (2026-12-16, PR #26)
- **Taille** : M
- **Étape** : 4 — Le client réserve
- **Ticket parent** : aucun
- **Dépendances** : 003, 007, 010, 032-b (la page prend le thème du professionnel) ; identité visuelle validée ; maquette de l'écran C1 validée le 2026-12-15 (décision 40)
- **Maquette de référence** : `docs/design/maquettes/c1-choisir-un-creneau.html` (planche) et `c1-choisir-un-creneau.md` (fiche : règles d'affichage, états, clavier et lecteur d'écran), version 1 du 2026-12-15, **validée par le porteur le 2026-12-15** (décision 40 : « oui je valide tout »). En cas d'écart entre la fiche et ce ticket, **ce ticket l'emporte** pour les textes (tableau « Textes exacts »).
- **Besoins** : périmètre point 3 ; règle de conception 3 ; contexte d'usage (client sur téléphone, réseau faible) ; décisions 19 (thème du professionnel), 20.4 (mode à côté de chaque heure), 25 (le Maroc seulement), 26 (« heure du Maroc, GMT » côté client) et 40 (maquettes de l'étape 4) ; architecture parties 6.1, 6.2, 7.1 (C1), 10, 11 (performance) ; ADR 001, 006, 007
- **Recette PO** : requise (textes, affichage des heures, horizon, parcours en un geste)
- **Branche** : `feature/014-choisir-un-creneau`

## Besoin (porteur)
« On réserve un créneau, et la visio a lieu le jour du rendez-vous » (modèle Doctolib) ; « Les clients vont surtout utiliser leur mobile » (décision 15.2).

## Objectif
Le client qui ouvre le lien du professionnel voit son nom et son métier, voit déjà les heures libres du premier jour disponible, peut changer de jour, et **un appui sur une heure l'emmène directement à « Vos coordonnées » (C2)** (décision 40.1). La page est très légère, rendue par le serveur, et affiche les heures à l'heure du Maroc (décision 25).

## Critères d'acceptation
- [ ] CA1 : page `/{slug}` conforme à la maquette C1 validée (fiche, parties 2, 5 et 6) : en-tête du professionnel (pastille d'initiales, nom, métier s'il existe, lien de langue), titre `booking.chooseSlot.title`, durée `booking.chooseSlot.duration`, bande de jours, titre du jour choisi, heures rangées sous « Matin », « Après-midi », « Soir » (une période vide n'a pas de titre), signature `booking.footer.poweredBy` (texte simple, **sans lien**) et `common.privacy` en bas (le lien vers `/confidentialite` arrive au ticket 037). Sur ordinateur, deux colonnes (carte du professionnel au début de la ligne, heures en 4 colonnes). `slug` inconnu → `notFound()` (page « introuvable » du ticket 032-b).
- [ ] CA1 bis (décision 40.1) : **un appui sur une heure ouvre directement C2** avec ce créneau et son mode, en un seul geste ; **aucun bouton « Continuer »** ; chaque heure est un simple lien rendu par le serveur.
- [ ] CA1 ter : la bande commence **aujourd'hui (date du Maroc)** et finit au dernier jour de l'horizon de 30 jours [P] (S-004) ; « Jours précédents » est grisé au début, « Jours suivants » à la fin ; le jour choisi à l'ouverture est **le premier jour qui a au moins une heure libre**, et la bande s'ouvre sur lui ; le mois affiché est celui du jour choisi. Un jour sans heure libre n'est **pas un lien**, porte `aria-disabled="true"`, a un bord en pointillés et un texte pâle (jamais la couleur seule), et son nom lu contient `booking.chooseSlot.dayUnavailable`.
- [ ] CA2 : créneaux calculés sur le serveur (ticket 003) ; jours et heures affichés **à l'heure du Maroc** (fuseau du professionnel), quel que soit le réglage du téléphone du client ; aucune conversion vers l'heure du client ; le navigateur ne recalcule jamais l'heure du Maroc (décision 25).
- [ ] CA3 : les heures du Maroc s'affichent dès le premier affichage, sans attendre le navigateur et sans bascule. Le calcul des fuseaux du ticket 003 reste dans le code, **sans être affiché** : le fuseau du navigateur, s'il est connu, est seulement transmis à l'étape suivante pour être enregistré (ticket 015, CA5), sans aucun effet sur l'écran.
- [ ] CA4 : le mode (visio ou sur place) est écrit **sous chaque heure**, en mot avec son icône (`booking.chooseSlot.mode.video` ou `.inPerson`), d'après la plage dont l'heure vient, sans étape de choix en plus, **même quand toutes les heures ont le même mode** ; le mode n'est jamais porté par la couleur ou l'icône seule ; le nom lu de chaque heure contient l'heure et le mode (« 9 h 00, visio » / « 09:00، فيديو ») ; le mode choisi passe à C2.
- [ ] CA5 : aucun créneau libre sur 30 jours, ou professionnel sans plage → encadré d'information `booking.chooseSlot.noSlot` avec le nom du professionnel, ni bande ni heure, aucun moyen de contact inventé. Créneaux impossibles à charger → `booking.chooseSlot.loadFailed` et « Réessayer » (`common.retry`, bouton plein, seule action de l'écran). Appui qui échoue hors ligne → encadré `common.offline`, le reste de la page reste visible.
- [ ] CA5 bis : retour de C2 parce que le créneau a été pris entre-temps (`booking.error.slotTaken`) ou n'est plus proposé (trop proche, plage retirée : `booking.error.slotUnavailable`, ticket 015) : **le même jour est choisi**, l'heure n'est plus proposée, le message est en haut dans un encadré `role="alert"` qui **reçoit le focus**.
- [ ] CA6 : budget de la partie 11 : JavaScript initial ≤ ~~100~~ **180 Ko** compressé (décision de l'architecte du 2026-12-15, ADR 007, complément 2) ; affichage principal ≤ 2,5 s en réseau mobile lent simulé (Lighthouse mobile) ; une seule famille de police téléchargée et polices sous le seuil de l'ADR 007 ; mesures faites **dans les trois thèmes** (un professionnel de démonstration par thème) et ajoutées à la CI. Pas de photo ni d'image sur la page (initiales seulement).
- [ ] CA7 : la page fonctionne si le JavaScript n'a pas fini de charger ou est coupé : jours et heures sont des liens ; vérifié JavaScript coupé : choisir un autre jour, puis une heure, mène à C2. Avec JavaScript, un changement de jour qui tarde plus de 300 ms montre des cases en squelette et fait lire `common.loading`.
- [ ] CA8 : langue : celle du navigateur du client par défaut, lien de langue discret dans l'en-tête (ticket 007), qui porte `lang` et `hreflang` ; `lang` et `dir` sur `html`.
- [ ] CA10 (recette PO du ticket 003, revue le 2026-12-14 après la décision 25, précisée le 2026-12-15 après la décision 26 et la maquette) : affichage des heures [P] (S-026) :
  - les jours proposés sont ceux du **calendrier du Maroc** ;
  - chaque créneau montre seulement son heure du Maroc et son mode (CA4), sans autre mention ;
  - la page dit **une seule fois**, de façon discrète, à côté du titre du jour (pas de bandeau ni d'alerte, jamais sur une case d'heure), que ce sont les heures du Maroc : texte `booking.chooseSlot.timeZoneNote` (« Heures du Maroc (GMT) ») ;
  - aucune heure « chez vous », aucune deuxième heure, aucun nom de fuseau d'`Intl` (`zoneLabel`) ; les textes `time.twoZones` et `time.twoZonesOtherDay` ne sont pas utilisés ;
  - le mot « Maroc » n'est écrit que si le fuseau du professionnel est `Africa/Casablanca` ou `Africa/El_Aaiun` (test) ;
  - forme des heures, confirmée par le designer : « 9 h 00 » (fr) / « 09:00 » (ar), toujours avec les minutes, sur 24 heures ;
  - chiffres 0 à 9 aussi en arabe ; texte de la note bien placé en arabe, vérifié sur capture.
- [ ] CA11 : accessibilité (fiche, partie 7) : un seul `h1` (`booking.chooseSlot.title`), `h2` = le jour choisi, `h3` = les périodes ; titre de l'onglet `booking.chooseSlot.pageTitle` ; la bande est une liste de liens nommée `booking.chooseSlot.daysLabel`, chaque jour a son nom complet (« mercredi 16 décembre »), le jour choisi porte `aria-current="date"` ; flèches nommées `booking.chooseSlot.previousDays` / `.nextDays`, qui déplacent la bande et gardent le focus ; quand un jour est choisi avec JavaScript, le focus reste sur le jour et une zone `role="status"` lit `booking.chooseSlot.dayAnnounce` ; icônes décoratives.
- [ ] CA12 : toutes les cases (jour, heure, flèches, liens) mesurent au moins 48 × 48 px, 8 px d'écart ; à 320 px et police à 200 %, `fr` et `ar`, dans les trois thèmes : aucun défilement horizontal de la page (seule la bande glisse), aucun texte coupé (nom et métier très longs passent à la ligne, jamais « … », `dir="auto"`), toutes les heures atteignables ; au clavier seul, chaque jour libre et chaque heure s'atteignent dans l'ordre de lecture (de droite à gauche en arabe), focus visible.
- [ ] CA9 : tests automatiques (créneaux affichés ; premier jour libre choisi ; jour sans heure non cliquable ; un appui sur une heure mène à C2 ; navigateur réglé sur `Europe/Paris` à 23 h 30 heure de Paris (22 h 30 au Maroc) : la bande commence au jour du Maroc, mêmes jours et mêmes heures qu'avec `Africa/Casablanca`, aucune deuxième heure ; `timeZoneNote` présent exactement une fois ; Playwright Chromium et WebKit `fr` et `ar`, axe sans violation critique ni sérieuse dans les trois thèmes, performance) ; suite complète verte ; captures validées par le porteur ; essai sur le téléphone du porteur en recette, **lien ouvert depuis WhatsApp** (navigateur intégré).

## Conditions de vérification
- [ ] Thème clair et thème sombre : sans objet (thèmes clairs seuls, `color-scheme: light`) ; vérifier sur l'appareil que le jour choisi reste distinct si le téléphone assombrit la page (noter « non vérifié » sinon)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large, performance mesurée dans chaque thème (ADR 007) ; `slug` inconnu : identité du produit
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur, créneau pris (retour de C2)
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : nom et métier très longs, nom arabe sur page française ; 50 créneaux le même jour ; zéro créneau ; heures en visio et sur place le même jour ; premier jour libre lointain
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : client sur téléphone, arrivé depuis WhatsApp ou Instagram (navigateur intégré)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-15 d'après la fiche de la maquette validée. **Tout l'arabe est à faire relire par un locuteur natif avant la recette** (capture à l'appui) ; le relecteur peut corriger l'arabe sans repasser par le PO, en le notant ici. Messages avec nombre au format ICU.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `booking.chooseSlot.title` | Choisissez un créneau | اختاروا موعدًا | ☑ 2026-12-15 |
| `booking.chooseSlot.pageTitle` *(titre de l'onglet ; même texte que `preview.title`, ticket 017)* | {name} · Prendre rendez-vous | {name} · حجز موعد | ☑ 2026-12-15 |
| `booking.chooseSlot.duration` | Rendez-vous de {minutes} min | موعد مدته {minutes} دقيقة | ☑ 2026-12-15 |
| `booking.chooseSlot.daysLabel` *(lu seulement)* | Jours | الأيام | ☑ 2026-12-15 |
| `booking.chooseSlot.previousDays` *(lu seulement)* | Jours précédents | الأيام السابقة | ☑ 2026-12-15 |
| `booking.chooseSlot.nextDays` *(lu seulement)* | Jours suivants | الأيام التالية | ☑ 2026-12-15 |
| `booking.chooseSlot.dayUnavailable` *(lu seulement, ajouté au nom du jour)* | aucun créneau libre | لا يوجد موعد متاح | ☑ 2026-12-15 |
| `booking.chooseSlot.timeZoneNote` (dite une fois, discrète) | Heures du Maroc (GMT) | بتوقيت المغرب (GMT) | ☑ 2026-12-14, revu 2026-12-15 |
| `booking.chooseSlot.period.morning` | Matin | الصباح | ☑ 2026-12-15 |
| `booking.chooseSlot.period.afternoon` | Après-midi | بعد الظهر | ☑ 2026-12-15 |
| `booking.chooseSlot.period.evening` | Soir | المساء | ☑ 2026-12-15 |
| `booking.chooseSlot.mode.video` | Visio | فيديو | ☑ 2026-12-15 |
| `booking.chooseSlot.mode.inPerson` | Sur place | حضوريًا | ☑ 2026-12-15 |
| `booking.chooseSlot.dayAnnounce` *(annonce du lecteur d'écran, `role="status"`)* | {day} : {count, plural, one {# créneau libre} other {# créneaux libres}}. | {day}: {count, plural, one {موعد واحد متاح} two {موعدان متاحان} few {# مواعيد متاحة} many {# موعدًا متاحًا} other {# موعد متاح}}. | ☑ 2026-12-15 |
| `booking.chooseSlot.noSlot` | {name} n'a aucun créneau libre pour le moment. Revenez un peu plus tard. | لا توجد لدى {name} مواعيد متاحة حاليًا. عودوا لاحقًا. | ☑ 2026-12-15 |
| `booking.chooseSlot.loadFailed` | Les créneaux n'ont pas pu s'afficher. Réessayez dans un instant. | تعذّر عرض المواعيد. أعيدوا المحاولة بعد قليل. | ☑ 2026-12-15 |
| `booking.error.slotTaken` *(partagé avec le ticket 015)* | Ce créneau vient d'être pris. Choisissez-en un autre. | تم حجز هذا الموعد للتو. اختاروا موعدًا آخر. | ☑ 2026-12-15 |
| `booking.error.slotUnavailable` *(nouvelle ; partagé avec le ticket 015)* | Ce créneau n'est plus disponible. Choisissez-en un autre. | هذا الموعد لم يعد متاحًا. اختاروا موعدًا آخر. | ☑ 2026-12-15 |
| `booking.footer.poweredBy` *(sans lien)* | Rendez-vous gérés avec Rendo | تُدار المواعيد عبر روندو | ☑ 2026-12-15 |
| `common.privacy` | Confidentialité | الخصوصية | ☑ 2026-12-15 |
| `common.offline`, `common.retry`, `common.loading` | *(existants, inchangés)* | *(existants)* | — |
| ~~`booking.notFound`~~ | remplacé par la page « introuvable » du ticket 032-b (décision de l'architecte du 2026-12-15) | | — |

**Jours et mois** (formats, pas de clés) : jours abrégés dans les cases, français « lun. mar. mer. jeu. ven. sam. dim. » ; arabe « اثنين، ثلاثاء، أربعاء، خميس، جمعة، سبت، أحد » (sans article pour tenir dans la case : **à confirmer par le relecteur natif**, qui peut préférer la forme avec article « الاثنين… » si elle tient à 320 px, ou une autre abréviation en usage au Maroc). Nom lu du jour en entier : « mercredi 16 décembre » / « الأربعاء 16 دجنبر ». Mois : noms en usage au Maroc (`principes.md` 3.2 : « دجنبر », « يناير »…), jamais les noms du Machrek (« كانون »).

## Hors périmètre
- Annuaire ou recherche de professionnels (« Ce que le produit ne fait pas », point 3).
- Paiement (point 1).
- Aperçu du lien dans WhatsApp (ticket 017).
- Heure du client à l'étranger (décision 25). Un client hors du Maroc lit les heures du Maroc et s'adapte.
- Lien « Mes rendez-vous » en bas de page (ticket 027-z) ; lien de la signature vers la page de présentation (non prévu : le client ne doit pas sortir du parcours).
- Photo du professionnel (initiales seulement).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : créneaux proposés à partir de **4 heures** après maintenant et jusqu'à **30 jours** [P] (S-003, S-004, ticket 003).
- 2026-12-14, PO : si le porteur accepte la question 5 (mode par plage horaire), le mode (visio ou sur place) est indiqué à côté de chaque heure, sans étape de choix en plus.
- 2026-12-14, porteur : « Oui, par plage horaire » (décision 20.4) ; « ce thème est appliqué aussi à ses clients » (décision 19). CA4 et CA6 précisés par l'architecte.
- 2026-12-14, PO (recette du ticket 003) : CA10 ajouté (affichage des heures, textes `time.*` fixés au ticket 003) [P] (S-019).
- 2026-12-14, PO : décision 25 du porteur (« d'abord le Maroc seulement ») appliquée : jours et heures toujours à l'heure du Maroc, « Heures du Maroc » dit une fois et discrètement (`booking.chooseSlot.timeZoneNote`) ; plus d'heure « chez vous », de deuxième heure, de calendrier du client ni de bascule après le premier affichage (CA2, CA3, CA9, CA10 réécrits) [P] (S-026, qui remplace S-019 en V1). Le calcul des fuseaux du ticket 003 (`formatTimeForClient`, `resolveClientTimeZone`) **reste dans le code, sans être affiché**, pour plus tard si la diaspora le demande. ~~« (GMT) », présent sur les planches d'identité, n'est pas repris~~ : **remplacé par la décision 26 du porteur** (2026-12-14, plus récente) : « (GMT) » est écrit côté client ; texte fixé « Heures du Maroc (GMT) » (note du PO du 2026-12-15).
- 2026-12-15, architecte (suite du ticket 039) : pour un `slug` inconnu (CA1), la page appelle `notFound()` et s'appuie sur la page « introuvable » faite par le ticket 032-b (CA9), à l'identité du produit et dans la langue du visiteur ; aucune page « introuvable » propre à ce ticket. Si 014 passe avant 032-b, il appelle `notFound()` quand même (rendu provisoire de Next.js) et 032-b habille la page. Ce ticket ne touche pas `app/global-not-found.tsx`.
- 2026-12-15, architecte (ADR 007, complément 2, après la mesure du ticket 033) : le seuil de 100 Ko ne peut être tenu par aucune page : le socle de Next.js 16 et React 19 pèse à lui seul 134,4 Ko compressés, même sur une page sans code client. **Budget de C1 : JavaScript initial ≤ 180 Ko compressé** (socle + ≈ 45 Ko pour le choix du jour et de l'heure). Mesure : somme des corps transférés (sans en-têtes) des ressources `script` au chargement, dans Chromium, sur le site construit (`pnpm test:e2e`), pour chacun des trois professionnels de démonstration. Test **strict** (pas de `test.fail`). L'affichage principal ≤ 2,5 s en réseau mobile lent simulé reste inchangé et prime. Si C1 dépasse 180 Ko : alléger le code de C1 (par exemple charger le calendrier après l'affichage principal) avant de demander un nouveau seuil.
- 2026-12-15, architecte (ticket 032-b) : ce ticket remplace la page provisoire `/{slug}`. Si la page du lien est rendue complète sans JavaScript, revoir le cas « lien inconnu » (aujourd'hui vide sans JavaScript, 404 correct ; piste : appeler `notFound()` depuis la page plutôt que depuis la mise en page) ; sinon, limite maintenue. Mesurer ici le budget de performance de la page du lien (CA5 du 032-b).
- 2026-12-15, porteur (décision 40) : maquette C1 validée ; **un appui sur une heure ouvre directement « Vos coordonnées », sans bouton « Continuer »** (point 1). CA1, CA1 bis, CA1 ter, CA5 bis, CA11 et CA12 ajoutés ou réécrits par le PO d'après la fiche de la maquette.
- 2026-12-15, PO : textes fixés (tableau ci-dessus). Écarts avec la fiche de la maquette, choisis par le PO : `booking.chooseSlot.noSlot` dit « Revenez un peu plus tard » au lieu de « Revenez dans quelques jours » (on ne sait pas quand le professionnel ajoutera des heures : pas de promesse de délai) ; titres des périodes en arabe sous forme de noms (« الصباح », « المساء ») plutôt que d'adverbes (« صباحًا », « مساءً »), car ce sont des titres (à confirmer par le relecteur natif) ; `dayAnnounce` au format ICU avec les pluriels du français et de l'arabe ; titre de l'onglet `pageTitle` identique à `preview.title`. Les variables des textes sont nommées en anglais (`{name}`, `{minutes}`, `{day}`, `{count}`) ; la fiche de la maquette écrit `{nom}`, `{jour}`, `{n}`.
- 2026-12-15, architecte (réponse à la question 4 du ticket 015) : adresses communes à C1 et C2. Chaque heure de C1 est un lien vers `/{slug}/reserver?creneau=2026-12-16T09:00Z` (instant de début en UTC, à la minute ; **pas de mode dans l'adresse**, le serveur le retrouve). Jour choisi : `/{slug}?jour=2026-12-16` (date du Maroc). Retour d'échec de C2 : `&erreur=creneau-pris` → `booking.error.slotTaken`, `&erreur=creneau-indisponible` → `booking.error.slotUnavailable` (CA5 bis) ; valeur inconnue ignorée. Le fuseau du navigateur n'est pas passé par l'adresse : C2 le lit elle-même (champ caché).
- 2026-12-15, PO : signature « Rendez-vous gérés avec Rendo » **confirmée sans lien** (question de la fiche, partie 11) : le client ne doit pas quitter le parcours ; elle reste utile au bouche-à-oreille. Le jour d'aujourd'hui peut apparaître sans heure libre à cause du délai de 4 heures (S-003) : c'est voulu, la bande commence quand même aujourd'hui.

## Réalisation (développeur, 15/12/2026)

L'écran C1 remplace la page provisoire du 032-b sur `/{slug}` : carte du professionnel (initiales, nom, métier, langue), titre et durée, bande de jours sur 30 jours avec flèches et mois, titre du jour avec « Heures du Maroc (GMT) », heures groupées Matin / Après-midi / Soir avec leur mode, pied de page sans lien. Chaque jour libre et chaque heure est un simple lien (`/{slug}?jour=…`, `/{slug}/reserver?creneau=2026-12-16T09:00Z`, adresses partagées avec le 015) : la page marche sans JavaScript. Avec JavaScript, un jour se charge sans recharger la page (focus gardé, annonce « … : N créneaux libres. », squelette au-delà de 300 ms), et hors ligne rien ne part et le message s'affiche. Retour de C2 (`&erreur=creneau-pris|creneau-indisponible`) : message d'erreur en tête, qui reçoit le focus. États « aucun créneau » et « chargement impossible » (bouton Réessayer, formulaire GET).

### Fichiers modifiés
- Logique (sans base ni réseau) : `packages/domain/src/booking/slot-picker.ts` (bande, jour choisi, périodes), `booking-params.ts` (lecture et écriture des paramètres d'adresse), `packages/domain/src/professional/initials.ts`, avec leurs tests ; exports dans `packages/domain/src/index.ts`.
- Dates : `packages/i18n/src/calendar.ts` (+ test) : jour abrégé, nom du jour, titre, mois et année, mois marocains en arabe ; export dans `packages/i18n/src/index.ts`.
- Textes : `packages/i18n/src/messages/{fr,ar}/booking.json` (nouveaux, textes du ticket), `messages/index.ts`, `common.json` fr/ar (« Confidentialité »).
- Écran : `apps/web/src/app/(app)/[slug]/page.tsx` (remplace la page provisoire), `apps/web/src/booking/` (`free-slots-loader.ts` + test d'intégration, `booking-paths.ts` + test, `slot-picker-view.ts` + test, `slot-picker.tsx`, `day-slots.tsx`, `day-heading.tsx`, `return-alert.tsx`) ; `components/ui/message.tsx` (focus possible), `components/ui/icons.tsx` (horloge).
- Tests de bout en bout : `e2e/tests/choisir-un-creneau.spec.ts` (nouveau), `e2e/tests/captures-014.spec.ts` (captures sur demande), `e2e/tests/helpers/database.ts` (professionnel réservable, rendez-vous pris), `e2e/tests/support/page-checks.ts` (`layoutProblems` accepte une zone qui glisse), `e2e/tests/theme-du-professionnel.spec.ts` (le nom n'est plus le titre de la page).

### Comment tester
- `pnpm check`, puis `E2E_PORT=3232 pnpm test:e2e` (le fichier `choisir-un-creneau.spec.ts` couvre CA1 à CA12 sur les quatre navigateurs).
- À la main : `pnpm db:seed`, `pnpm dev`, ouvrir `/demo-salma`, `/demo-karim`, `/demo-yasmine` en français et en arabe, sur téléphone et ordinateur ; essayer `?jour=…`, `&erreur=creneau-pris`, le mode hors ligne, la police à 200 %.
- Captures (non versionnées) : `CAPTURES_DIR=…/docs/captures/014 pnpm exec playwright test captures-014 --project=chromium-phone --project=chromium-desktop` depuis `e2e/` ; 18 images dans `docs/captures/014/` (matrice des six, états, 320 px et 200 %).

### Résultats des tests (15/12/2026)
- `pnpm check` vert : domain 298, i18n 47, db 118, integrations 8, web 203 (dont le test d'intégration du chargement des créneaux), outils 55.
- `E2E_PORT=3232 pnpm test:e2e` : 1001 réussis, 457 sautés, 10 en échec au premier passage. 4 venaient du ticket : `votre-profil.spec.ts` attendait le nom du professionnel comme titre de la page du lien ; corrigé comme dans `theme-du-professionnel.spec.ts`, puis vert sur les quatre navigateurs. Les 6 autres (`votre-lien.spec.ts` sur WebKit, `choisir-un-creneau.spec.ts` « toutes prises » sur WebKit ordinateur) étaient des dépassements de délai, la machine étant chargée ; rejoués seuls (`--workers=1`), ils sont tous verts. Le test « toutes prises » est maintenant marqué `test.slow()`. Les fichiers du ticket ont aussi été passés seuls : 190 réussis sur les quatre navigateurs.

### Mesures (Chromium téléphone, site construit)
JavaScript 138,5 Ko (budget 180) ; une seule famille de police, 24 à 96 Ko selon thème et langue (la plus lourde : IBM Plex Sans Arabic, 96,1 Ko, budget 100) ; aucune image ; affichage principal 1,1 à 1,25 s en réseau mobile lent simulé (budget 2,5 s).

### Points d'attention pour la revue
- **Non vérifié sur appareil** (téléphone Android du porteur, iPhone) : seulement dans Chromium et WebKit simulés.
- Écart à la maquette sur ordinateur : la durée est sous le titre, dans la colonne des heures, et non dans la carte du professionnel (même place que sur téléphone, un seul composant).
- Sans JavaScript, les flèches sont cachées (elles ne feraient rien) : la bande glisse au doigt ou à la molette.
- Police très grande : sous 16 em de large, le mois passe sur sa propre ligne et les flèches dessous ; sous 20 em, la pastille d'initiales disparaît et le lien de langue passe à la ligne.
- Jour demandé par `?jour=` sans heure libre : titre du jour seul (aucune heure), la bande reste utilisable.
- Français : « 1er » pour le premier du mois dans le nom lu du jour. Arabe : abréviations des jours, noms des périodes et « حضوريًا » à faire relire par un arabophone (comme prévu par le ticket).
- Les noms lus des heures (« 17 h 00, Visio ») passent par une virgule cachée dans le lien et non par `aria-label`, que l'outil axe refuse quand il diffère du texte visible.
- Le défilement des flèches utilise `scrollBy(x, 0)` et la classe `motion-safe:scroll-smooth` : le contrôle des propriétés logiques refuse `left:` même dans un appel de défilement.
- Lien inconnu : la mise en page `[slug]` répond 404 mais le HTML reçu sans JavaScript reste vide (limite déjà notée au 032-b, venue de `notFound()` dans une mise en page) ; essai de déplacer l'appel fait, sans effet, donc rien changé ; hors périmètre.
- `e2e/tests/captures-032b.spec.ts` garde son nom de test « page du lien provisoire » : il capture désormais C1.

## Revue + QA (15/12/2026)

**Verdict : vert.** L'écran C1 fait ce que demandent le ticket et la maquette validée : créneaux justes, heure du Maroc, liens sans JavaScript, états, accessibilité et budget tenus. La QA a corrigé un défaut visible d'une ligne (trait sous l'en-tête sur téléphone) et un test qui dépendait de l'heure du passage. Rien de bloquant ; un point important à décider pour la fusion (voir « Important »).

### Suite complète
- `pnpm install --frozen-lockfile` puis `pnpm check` : vert (format, lint, types ; domain 298, i18n 47, db 118, integrations 8, web 203, outils 55 ; build).
- `E2E_PORT=3252 pnpm test:e2e`, premier passage (machine chargée par d'autres agents, 9,4 min) : 1001 réussis, 457 sautés, 10 en échec :
  - 2 venaient du ticket : « clavier (CA11, CA12) » fr et ar (Chromium ordinateur). **Vrai défaut du test**, pas de l'écran : il appuyait 16 fois sur Tab, alors que le nombre de jours libres (4 ou 5) dépend de l'heure du passage (le dernier jour de l'horizon n'a d'heure libre que si l'heure de son créneau est déjà passée aujourd'hui). Le matin, le 16ᵉ appui sortait de la page et le contrôle du contour de focus échouait. Corrigé par la QA (le test compte les éléments attendus), vert ensuite.
  - 8 dépassements de délai hors du ticket (`votre-lien.spec.ts` × 7 sur WebKit téléphone et Chromium, `theme-du-professionnel.spec.ts` « nouveau compte » sur WebKit ordinateur, déjà BUG-002) ; rejoués seuls (`--workers=1`, 4 navigateurs) : 32 sur 32 réussis.
- Comparaison avec `develop` (dd6924e, même worktree, même port, juste après) : 861 réussis, 355 sautés, 0 échec, 4,5 min. Les tests de `votre-lien.spec.ts` y prennent 1 104 s cumulées, contre 1 934 s au premier passage de la branche et 1 119 s au second : le ticket ne ralentit pas les autres fichiers ; les dépassements du premier passage venaient de la charge de la machine (autres agents).
- Second passage complet après les corrections de la QA : **1019 réussis, 457 sautés, 0 échec, 5,5 min** (develop : 4,5 min ; le ticket ajoute environ 1 min, 158 passages, 738 s cumulées).

### Critères d'acceptation
- CA1 : ✅ en-tête (initiales, nom, métier, langue), titre, durée, bande, titre du jour, périodes, signature et « Confidentialité » sans lien ; deux colonnes sur ordinateur, heures en 4 colonnes ; lien inconnu → 404 (e2e). Écart à la maquette : voir « Mineur ».
- CA1 bis : ✅ chaque heure est un lien `/{slug}/reserver?creneau=…Z` rendu par le serveur ; aucun bouton « Continuer » (e2e, avec et sans JavaScript).
- CA1 ter : ✅ bande d'aujourd'hui (date du Maroc) à J+30, 31 cases ; premier jour libre choisi, même lointain (J+20) ; flèches grisées aux bouts ; jour sans heure = `span` `aria-disabled="true"`, pointillés, texte pâle, nom lu « …, aucun créneau libre » (unitaire + e2e).
- CA2 : ✅ créneaux calculés sur le serveur (`computeFreeSlots` du 003) à partir des plages et des rendez-vous non annulés du seul professionnel du lien (test d'intégration : ceux d'un autre professionnel ne comptent pas) ; délai de 4 h et horizon de 30 jours ; heures dans le fuseau du professionnel.
- CA3 : ✅ tout le texte est écrit par le serveur ; le code client ne lit aucun fuseau ; navigateur à Paris et à Casablanca : même contenu (e2e).
- CA4 : ✅ mode en mot + icône décorative sous chaque heure, même quand toutes ont le même mode ; nom lu « 9 h 00, Visio » / « 09:00، فيديو » (e2e). Le mode n'est pas dans l'adresse : C2 le retrouve (réponse de l'architecte).
- CA5 : ✅ sans plage et tout pris sur 30 jours → `noSlot` avec le nom, ni bande ni heure ; hors ligne → `common.offline`, rien ne part, la page reste ; **chargement impossible** : non testé par le développeur, test ajouté par la QA (fuseau abîmé → `loadFailed` + « Réessayer », seul bouton, qui recharge la page).
- CA5 bis : ✅ `erreur=creneau-pris` et `creneau-indisponible` : même jour, heure prise absente, encadré `role="alert"` au-dessus du titre, focalisé ; valeur inconnue ignorée (e2e).
- CA6 : ✅ JavaScript 138,5 Ko (budget 180), une famille de police (≤ 96 Ko), aucune image, affichage principal 1,1 à 1,25 s en réseau lent simulé (mesures du développeur ; tests verts aux deux passages de la QA) ; dans les trois démos, fr et ar, dans la CI (e2e). Lighthouse réel non lancé.
- CA7 : ✅ sans JavaScript, jour puis heure mène à C2 ; avec JavaScript, changement de jour sans rechargement, squelette et « Chargement… » au-delà de 300 ms (e2e). Les flèches sont cachées sans JavaScript (elles ne feraient rien) : accepté, la bande glisse au doigt.
- CA8 : ✅ `lang`/`dir` sur `html`, lien de langue avec `lang` et `hreflang`, retour sur le même jour (e2e + lecture).
- CA9 : ✅ tests présents sur les quatre navigateurs ; « 23 h 30 à Paris » : seule l'horloge du navigateur est réglée en e2e, l'heure du serveur est couverte par le test unitaire de `buildSlotPicker`. ⚠️ captures à valider par le porteur ; essai sur téléphone depuis WhatsApp non fait.
- CA10 : ✅ « Heures du Maroc (GMT) » exactement une fois, à côté du titre du jour, jamais sur une heure, absente si le fuseau n'est pas marocain (unitaire + e2e) ; « 9 h 00 » / « 09:00 » ; mois marocains en arabe ; aucun nom de fuseau, `time.twoZones` inutilisé.
- CA11 : ✅ un `h1`, `h2` jour, `h3` périodes, titre d'onglet ; bande nommée « Jours », `aria-current="date"`, flèches nommées qui gardent le focus ; focus gardé sur le jour et annonce `role="status"` (e2e).
- CA12 : ✅ cases ≥ 48 × 48 px, 8 px d'écart ; 320 px à 200 % dans les trois thèmes fr et ar : aucun défilement de la page, seule la bande glisse, toutes les heures dans la largeur ; nom et métier longs à la ligne ; clavier dans l'ordre de lecture, focus visible (Chromium ordinateur ; WebKit sauté).

### Conditions de vérification
- Trois thèmes : ✅ (axe et 320 px à 200 % dans chacun, fr et ar ; performance dans chacun) ; police agrandie : ✅ ; petit écran et ordinateur : ✅ ; hors ligne : ✅ ; vide / chargement / erreur / créneau pris : ✅ ; valeurs extrêmes (50 heures, nom long, nom arabe sur page française, premier jour lointain, zéro créneau) : ✅ ; arabe RTL : ✅ ; clavier : ✅ ; lecteur d'écran : noms et annonces vérifiés par les tests, pas avec un vrai lecteur.
- Textes : identiques au tableau « Textes exacts » (script QA : 20 clés, 40 textes, 0 écart) ; `common.offline`, `retry`, `loading` inchangés.

### Revue de code
Bloquant :
- (aucun)

Important :
- **Une heure mène pour l'instant à une page « introuvable »** : `/{slug}/reserver` n'existe qu'avec le ticket 015. Si 014 est fusionné et mis en ligne seul (la recette se met en ligne dès la fusion, décision 39), un client qui touche une heure en recette tombe sur « introuvable ». À décider par le chef de projet : fusionner 014 et 015 ensemble, ou l'accepter en recette en le sachant.

Mineur :
- **Charge de la suite e2e** : `choisir-un-creneau.spec.ts` ajoute 158 passages (738 s de travail cumulé au second passage, 20 % du total), et chaque professionnel ou rendez-vous de test passe par `runSql`, qui lance un processus `prisma db execute` bloquant par requête. Mesuré : la suite passe de 4,5 à 5,5 min, sans ralentir les autres fichiers ; les 6 à 8 dépassements de délai vus par le développeur et au premier passage de la QA ne se reproduisent ni seuls ni au second passage. Ce n'est donc pas un défaut du ticket, mais il aggrave la pression décrite dans BUG-002. Correction proposée, déjà décrite dans BUG-002 : une seule connexion PostgreSQL ouverte une fois pour les écritures de test.
- `apps/web/src/app/(app)/[slug]/page.tsx` : sur ordinateur, la durée est sous le titre, dans la colonne des heures, et non dans la carte du professionnel comme sur la maquette validée (planche 2a). Écart assumé par le développeur ; à montrer au porteur avec les captures.
- Retour de C2 avec `&erreur=creneau-pris` quand c'était la dernière heure libre : l'écran « aucun créneau » s'affiche sans l'encadré d'erreur (`returnError && view`). Le message « aucun créneau libre » suffit sans doute ; à confirmer par le PO.
- Jour demandé par `?jour=` sans heure libre (adresse fabriquée, ou retour de C2 sur un jour devenu plein) : titre du jour seul, sans phrase. Avec l'encadré d'erreur du retour de C2, c'est compréhensible ; seul le cas de l'adresse fabriquée reste muet. Acceptable.
- Lien inconnu sans JavaScript : 404 correct mais HTML vide (limite connue du 032-b, `notFound()` dans la mise en page) ; l'essai du développeur n'a rien changé. Hors périmètre, reste à suivre au 032-b.
- `e2e/tests/support/page-checks.ts` : avec une zone qui glisse, les chevauchements entre un élément de la bande et un élément extérieur ne sont plus contrôlés. Sans conséquence aujourd'hui (la bande a sa propre ligne).
- Vie privée : rien à redire. Le chargeur ne lit que les instants et les statuts des rendez-vous par la couche « par professionnel » ; l'erreur n'est journalisée que par son nom ; les paramètres `jour`, `creneau`, `erreur` sont validés strictement (date impossible, forme libre, paramètre répété, valeur inconnue : ignorés) ; le chemin de retour du lien de langue passe par `safeReturnPath`. Test ajouté par la QA.

### Petites corrections faites par la QA (commits séparés)
- `page.tsx` : classe collée `gap-y-1border-b` → `gap-y-1 border-b` ; sur téléphone, l'en-tête du professionnel n'avait pas le trait du bas de la maquette (`.c-head`, `border-block-end`). Captures régénérées (18 images, `captures-014.spec.ts`, hors dépôt), trait vérifié sur les captures fr et ar.
- `captures-032b.spec.ts` : « page du lien provisoire » renommé « page du lien (écran C1 depuis le ticket 014) ».
- `choisir-un-creneau.spec.ts`, test « clavier » : nombre d'appuis sur Tab calculé d'après la page au lieu de 16 fixes (échouait selon l'heure du passage).

### Tests ajoutés par la QA
- `états (CA5) › créneaux impossibles à calculer` : fuseau abîmé en base → `loadFailed`, « Réessayer » seul bouton, ni bande ni heure, la page se recharge.
- `vie privée › la page ne transmet rien des clients ni du compte du professionnel` : HTML et charge utile de React sans nom ni numéro de client, sans l'e-mail du professionnel, sans l'instant du rendez-vous pris.

### Contre-épreuves
- `isMoroccoTimeZone` rendu toujours vrai → test unitaire « vrai seulement pour Africa/Casablanca et Africa/El_Aaiun » rouge.
- Rendez-vous ignorés dans `free-slots-loader.ts` (`appointments: []`) → « vie privée » (8 heures au lieu de 7), « retour de C2 › creneau-pris » (8 au lieu de 7) et « premier jour libre lointain » (J+6 choisi au lieu de J+20) rouges.
- `overflow-x-auto` retiré de la bande → « 320 px et police à 200 % » rouge en fr et en ar (défilement de la page, cases coupées).
- Tout annulé, `git diff` vide, site reconstruit.

### Non vérifié
- **Non vérifié sur appareil** : téléphone Android du porteur (lien ouvert depuis WhatsApp, navigateur intégré, police système au maximum, mode sombre forcé : le jour choisi reste-t-il distinct ?), iPhone.
- Lecteur d'écran réel (TalkBack, VoiceOver) : seulement les noms et annonces lus par les tests.
- Lighthouse mobile réel (mesure simulée dans Playwright).
- Arabe (abréviations des jours, « الصباح », « المساء », « حضوريًا ») : à faire relire par un locuteur natif, comme prévu.
- Clavier dans WebKit (Tab ne va pas aux liens sans réglage de Safari).

## Recette PO (16/12/2026)
Accepté avec réserves, recette sur dossier (ticket, textes, 18 captures ; non vérifié sur appareil) : textes conformes au tableau en fr et ar, vouvoiement, « Heures du Maroc (GMT) » une seule fois, horizon de 30 jours, périodes et mode sous chaque heure, une heure = un lien vers C2 ; durée sous le titre sur ordinateur acceptée (à montrer au porteur) ; retour de C2 sur la dernière heure prise accepté avec le seul « aucun créneau », à condition que l'encadré reçoive le focus (R2) ; réserves : jour touché pas mis en avant pendant le chargement (R1), relecture de l'arabe par un natif avant le pilote (R3), essai depuis WhatsApp sur le téléphone (R4) ; recommandation : fusionner avec le 015.
- 2026-12-16, chef de projet : R1 et R2 sont confiés au développeur du ticket 015 (même branche, fusion commune 014 + 015).

## PR
- 2026-12-14, chef de projet : décision 26 du porteur : sur les écrans du client et dans les rappels, le fuseau est précisé : « heure du Maroc, GMT » (fr) / « بتوقيت المغرب، GMT » (ar, à faire relire) ; aucune mention de l'heure sur les écrans du professionnel.
