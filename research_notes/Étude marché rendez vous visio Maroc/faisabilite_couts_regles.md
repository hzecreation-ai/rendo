# Faisabilité, coûts et règles : outil marocain de rendez-vous avec visio intégrée

Notes de recherche, rédigées le 13 décembre 2026. Les tarifs sont ceux affichés sur les pages consultées ce jour (sauf mention contraire). Les points juridiques sont des repères à faire valider par un avocat ou un juriste marocain, pas un avis juridique.

**Taux de change utilisé : 1 USD ≈ 9,2 MAD (hypothèse de travail).** Je n'ai pas pu lire le cours de Bank Al-Maghrib de décembre 2026 : le dernier relevé trouvé indique seulement que le dirham s'est apprécié de 0,9 % face au dollar du 29 octobre au 4 novembre 2026, sans niveau absolu — [Hespress / BAM](https://fr.hespress.com/495335-le-dirham-sapprecie-de-09-vis-a-vis-du-dollar-cette-semaine.html). Remplacer par le cours de référence publié chaque jour sur [bkam.ma](https://www.bkam.ma/fr/Trouvez-l-information-concernant/Reforme-du-regime-de-change/Calcul-du-cours-central-et-des-cours-limites-de-la-bande-de-fluctuation).

Hypothèse de calcul « séance type » utilisée partout : **1 séance de 45 min à 2 personnes = 90 minutes-participant**.

---

## 1. Visio intégrée : options, prix 2026, intégration, limites

### Takeaway
Toutes les briques gérées (Daily, Whereby, Zoom Video SDK, Agora, 100ms) coûtent du même ordre : **environ 0,30 à 0,38 USD par séance de 45 min à deux (≈ 3 à 3,5 MAD)**, avec 2 000 à 10 000 minutes gratuites par mois. LiveKit Cloud est nettement moins cher à la minute (≈ 10 fois), mais facture aussi la bande passante. Jitsi (JaaS) facture par utilisateur actif mensuel, ce qui pénalise un modèle « beaucoup de clients différents, peu de séances chacun ». Pour « un geste, sans rien installer », Whereby et Daily (salle prête à l'emploi dans le navigateur) sont les plus simples ; LiveKit et Agora demandent de construire l'interface.

### Cited Findings

**Daily (daily.co)** — page tarifs Video SDK consultée le 13/12/2026
- 10 000 minutes-participant gratuites par mois, puis 0,004 USD par minute-participant (palier 10 001–100 000), dégressif jusqu'à 0,0015 USD au-delà de 50 M — [Daily Video SDK pricing](https://www.daily.co/pricing/video-sdk/)
- Enregistrement cloud vidéo : 0,01349 USD par minute enregistrée + 0,003 USD/min de stockage ; facturé au temps réel, pas multiplié par le nombre de participants — [Daily](https://www.daily.co/pricing/video-sdk/)
- Option HIPAA + BAA (cadre santé américain) : 500 USD/mois — [Daily](https://www.daily.co/pricing/video-sdk/)
- Séance type : 90 × 0,004 = **0,36 USD ≈ 3,3 MAD** (au-delà des 10 000 min gratuites, soit ~110 séances gratuites/mois au total pour toute la plateforme).

**Whereby Embedded** — page tarifs consultée le 13/12/2026 (USD hors TVA)
- Free : 0 USD, 2 000 min-participant/mois, réunions limitées à 30 min, pas de dépassement possible — [Whereby Embedded pricing](https://whereby.com/information/embedded/pricing)
- Build : 10,99 USD/mois, 2 000 min incluses, puis 0,0042 USD/min-participant ; HIPAA en option 16,99 USD/mois — [Whereby](https://whereby.com/information/embedded/pricing)
- Séance type : 90 × 0,0042 = **0,38 USD ≈ 3,5 MAD**.

**Zoom Video SDK** — page officielle des tarifs
- Formule à l'usage sans frais annuels : 10 000 minutes incluses par mois, puis 0,0035 USD/minute ; remises sur volume ; enregistrement cloud en supplément — [Zoom Video SDK Rates](https://explore.zoom.us/docs/en-us/video-sdk-rates.html) ; [Zoom Video SDK fact sheet](https://developers.zoom.us/blog/video-sdk-fact-sheet/)
- Séance type : 90 × 0,0035 = **0,32 USD ≈ 2,9 MAD**.
- Prix de l'enregistrement : un ancien message du forum cite 0,01–0,015 USD/min, non confirmé pour 2026 — [Zoom devforum](https://devforum.zoom.us/t/pricing-for-zoom-video-sdk-recording-module/97925/4)

**Agora** — page tarifs RTC
- Par 1 000 minutes-participant selon la résolution : audio 0,99 USD, vidéo HD 3,99 USD, Full HD 8,99 USD (Premium) ; un niveau « Standard » moins cher est affiché (HD 1,99 USD, Full HD 4,59 USD) — [Agora RTC pricing](https://www.agora.io/en/pricing/agora-rtc) ; [Agora docs pricing](https://docs.agora.io/en/realtime-media/video/reference/pricing.md)
- 10 000 minutes Standard gratuites/mois, mais une page de la doc indique qu'elles ne s'appliquent plus après achat d'un forfait payant (contradiction interne) — [Agora docs](https://docs.agora.io/en/video-calling/overview/pricing)
- Séance type HD : 90 × 3,99/1000 = **0,36 USD** (ou 0,18 USD en Standard).

**LiveKit Cloud** — page tarifs consultée le 13/12/2026
- Build : gratuit, 5 000 minutes WebRTC, 50 Go de bande passante descendante, 100 connexions simultanées — [LiveKit pricing](https://livekit.com/pricing)
- Ship : à partir de 50 USD/mois, 150 000 minutes incluses, puis 0,0005 USD/min ; 250 Go inclus puis 0,12 USD/Go — [LiveKit](https://livekit.com/pricing)
- Scale : à partir de 500 USD/mois, 1,5 M minutes, 0,0004 USD/min, 3 To, 0,10 USD/Go — [LiveKit](https://livekit.com/pricing)
- LiveKit est aussi open source et auto-hébergeable (serveur SFU) ; SDK officiels web, iOS, Android et Flutter (non revérifié en détail sur la doc dans cette recherche).

**Jitsi : JaaS (service géré par 8x8) ou auto-hébergé**
- JaaS est facturé par utilisateur actif mensuel (MAU) : gratuit jusqu'à 25 MAU ; 300 MAU à 99 USD/mois, 1 500 à 499 USD, 3 000 à 999 USD, 5 000+ sur devis — [8x8 JaaS pricing (PH)](https://cpaas.8x8.com/ph/pricing/jitsi-as-a-service-pricing/)
- Dépassement : 0,99 USD par MAU selon la page australienne ; une autre page 8x8 cite « à partir de 0,35 USD/MAU » — sources 8x8 contradictoires selon la région — [8x8 JaaS (AU)](https://cpaas.8x8.com/au/pricing/jitsi-as-a-service-pricing) ; [8x8 Video API](https://www.8x8.com/products/apis/video)
- Enregistrement environ 0,01 USD/min selon des pages régionales (non confirmé sur la page principale) — [8x8 JaaS](https://cpaas.8x8.com/en/pricing/jitsi-as-a-service-pricing/)
- Jitsi Meet auto-hébergé : logiciel gratuit, seul le serveur et la bande passante sont payés (pas de tarif officiel, dépend de l'hébergeur) — [MassiveGrid Jitsi hosting](https://massivegrid.com/jitsi-hosting/) (fournisseur commercial, à titre indicatif).

**100ms**
- Pas de page officielle lue ; agrégateurs : 10 000 minutes gratuites/mois ; conférence à 0,004 USD/min selon une source, 0,017 USD/min (Full HD) selon une autre — écart important, à vérifier sur 100ms.live/pricing — [apis.io 100ms](https://apis.io/plans/100ms-live/100ms-live-plans-pricing/) ; [toolradar 100ms](https://toolradar.com/tools/100ms/pricing)
- Audio seul : −75 % ; BAA HIPAA +500 USD/mois (agrégateur) — [frontdeskreview 100ms](https://frontdeskreview.com/software/video-api/100ms/)

**Google Meet par simple lien**
- Je n'ai pas consulté de source 2026 dans cette recherche (voir Gaps).

### Inferences
- **Coût par séance** (45 min, 2 personnes) : Daily 0,36 USD ; Whereby 0,38 ; Zoom 0,32 ; Agora HD 0,36 (Standard 0,18) ; LiveKit Ship ≈ 0,045 USD de minutes + bande passante. Pour LiveKit, en supposant ~1,5 Mbit/s de vidéo descendante par personne, une séance consomme ~1 Go au total, soit ~0,12 USD : total ≈ **0,17 USD** (estimation de ma part, non issue d'une source).
- **JaaS** : un professionnel avec 20 clients différents par mois = ~21 MAU. Au palier 300 MAU / 99 USD, cela couvre ~14 professionnels : ≈ 7 USD par professionnel et par mois, quel que soit le nombre de séances. Rentable si les séances par client sont nombreuses, coûteux sinon.
- **« Un geste, sans rien installer »** : toutes ces briques reposent sur WebRTC, donc fonctionnent dans le navigateur du client via un simple lien. Whereby et Daily (Daily Prebuilt) fournissent une salle complète prête à afficher (iframe) : c'est le moins de travail. Zoom Video SDK, Agora, LiveKit, 100ms demandent de construire l'interface (boutons, grille vidéo), plus de travail mais plus de contrôle.
- **Mobile / Flutter** : intégrer une salle web dans une WebView est possible mais fragile (permissions caméra/micro, iOS) ; un SDK natif Flutter (LiveKit, Agora, Zoom, 100ms en proposent selon leurs sites — à vérifier pour chacun) est plus robuste. Le client final peut rester sur le web via un lien, sans installer l'appli.
- **Réseau mobile instable** : les services gérés ont des serveurs relais (TURN) et ajustent la qualité ; en auto-hébergement (Jitsi, LiveKit), il faut installer et maintenir soi-même ce relais, sinon une partie des appels échoue derrière certains réseaux d'opérateurs. Aucun de ces fournisseurs ne publie de point de présence au Maroc dans les pages lues : la latence passera probablement par l'Europe (proche, donc acceptable).
- **Paliers gratuits** : au lancement (quelques dizaines de professionnels), les 10 000 min gratuites de Daily ou Zoom couvrent ~110 séances/mois : la visio est quasi gratuite en phase pilote.

### Gaps
- Google Meet : pas de source 2026 vérifiée sur la création automatique de liens (API Google Calendar/Meet) ni sur les limites du compte gratuit (durée des réunions de groupe). À vérifier sur la doc Google Workspace. Point de principe : le client et le professionnel quittent alors l'outil, et le professionnel doit avoir un compte Google.
- Prix officiel 100ms non lu ; existence et maturité des SDK Flutter de chaque fournisseur non revérifiées une par une.
- Aucun test de qualité sur réseaux marocains (Maroc Telecom, Orange, inwi) trouvé.
- Aucun fournisseur ne précise dans les pages lues où sont hébergés ses serveurs média pour l'Afrique du Nord (impact sur le transfert de données, voir partie 3).

---

## 2. Rappels : WhatsApp, SMS, notifications, e-mail

### Takeaway
Depuis le **1er octobre 2026**, WhatsApp coûte nettement plus cher au Maroc : **0,023 USD par message « utilitaire » (≈ 0,21 MAD)**, contre 0,004 USD avant, et le rappel n'est plus gratuit même si le client a écrit dans les 24 h. Reste bien moins cher qu'un SMS via une plateforme internationale (0,16 à 0,25 USD, ≈ 1,5 à 2,3 MAD). Notifications de l'appli et e-mails : coût quasi nul mais moins lus. **Deux rappels WhatsApp par rendez-vous ≈ 0,42 MAD.**

### Cited Findings
- Meta a fait du Maroc un marché à tarif propre (sorti du groupe « Reste de l'Afrique ») le 1er octobre 2026, avec hausse des tarifs marketing, utilitaire et authentification et un nouveau tarif « authentification internationale » — [Meta, Pricing on the WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing.md)
- Tarif utilitaire et authentification Maroc : 0,004 USD (juillet 2026) → **0,023 USD** (octobre 2026), +475 % — [Gupshup changelog octobre 2026](https://partner-docs.gupshup.io/changelog/october-2026) ; même chiffre chez [Alibaba Cloud](https://www.alibabacloud.com/help/en/chatapp/whatsapp-message-rate-adjustments-and-service-conversation-message-billing). Je n'ai pas lu la grille officielle de Meta elle-même (fichier séparé) : chiffre confirmé par deux fournisseurs, pas par Meta directement.
- Authentification internationale Maroc : 0,0811 USD — [Gupshup](https://partner-docs.gupshup.io/changelog/october-2026)
- Remises de volume 5 à 25 % (jusqu'à 0,0173 USD au-delà de 80 M messages, agrégateur) — [Invent, WhatsApp pricing Morocco](https://www.useinvent.com/whatsapp-pricing/morocco)
- Depuis le 1er octobre 2026, les messages utilitaires envoyés dans la fenêtre de service client de 24 h sont payants (sauf fenêtre ouverte par une publicité « Click to WhatsApp ») — [Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing.md)
- Chaque numéro professionnel a 1 000 messages de service gratuits par mois (réponses libres à un client qui a écrit), non reportables — [Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing.md)
- Les messages proactifs passent par des **modèles** classés par objectif : marketing (promotion), utilitaire (transactionnel/informatif, ex. rappel de rendez-vous), authentification (code) ; Meta ne change ses tarifs qu'au 1er janvier, 1er avril, 1er juillet ou 1er octobre, avec au moins un mois de préavis ; prochaine fenêtre : 1er janvier 2027 — [Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing.md)
- Fournisseurs (BSP) : Gupshup, Twilio, Alibaba Cloud, Salesforce, Kommo, SleekFlow apparaissent dans les résultats avec leurs propres grilles ; ils ajoutent en général leur marge à celle de Meta — [Salesforce rate card nov. 2026](https://www.salesforce.com/en-us/wp-content/uploads/sites/4/WhatsApp-Business-Messaging-1000-Nov-2026.docx.pdf) ; [Kommo](https://support.kommo.com/docs/updated-pricing-rules-for-whatsapp-business)
- SMS via plateformes internationales vers le Maroc : Twilio 0,2244 USD/SMS — [Twilio SMS pricing Maroc](https://www.twilio.com/fr-fr/sms/pricing/ma) ; Plivo de 0,1613 USD (Maroc Telecom) à 0,2553 USD (Wana/inwi) selon l'opérateur — [Plivo](https://www.plivo.com/sms/pricing/ma/)
- Contrats directs avec opérateurs/agrégateurs locaux : 0,10 à 0,20 MAD par SMS selon un guide de fournisseur — [Sent.dm, Morocco SMS pricing](https://sent.dm/fr/resources/sms-pricing/morocco-sms-pricing) ; contredit par D7 Networks qui affiche 0,028 USD (≈ 0,26 MAD) — [D7 Networks](https://d7networks.com/sms/morocco/). Non confirmé à une grille officielle.
- Enregistrement du nom d'expéditeur (sender ID) auprès de l'ANRT : environ 3 semaines selon un fournisseur — [Sent.dm, guide ANRT](https://www.sent.dm/resources/morocco-sms-guide)

### Inferences
- Coût des rappels par rendez-vous (2 rappels : la veille et 1 h avant) :
  - WhatsApp : 2 × 0,023 = 0,046 USD ≈ **0,42 MAD** (+ marge du fournisseur).
  - SMS international : 2 × 0,16–0,25 = 0,32–0,50 USD ≈ **3 à 4,6 MAD** (aussi cher que la visio elle-même).
  - SMS via agrégateur local : 2 × 0,10–0,26 MAD ≈ **0,2 à 0,5 MAD** (si les tarifs locaux se confirment).
  - Notification de l'appli (Firebase Cloud Messaging, gratuit) et e-mail (quelques centimes pour 1 000 e-mails chez les services courants) : ≈ 0 ; mais le client qui réserve par un lien web n'a pas l'appli, donc la notification ne le touche pas.
- Bonne combinaison probable : e-mail de confirmation + un rappel WhatsApp (canal massivement utilisé au Maroc) + SMS de secours seulement si WhatsApp échoue.
- Le rappel de rendez-vous doit rester un modèle « utilitaire » sans contenu promotionnel ; sinon Meta peut le reclasser en « marketing », plus cher (tarif marketing Maroc non lu).

### Gaps
- Grille officielle Meta (fichier CSV/PDF des tarifs) non lue directement ; tarif « marketing » Maroc d'octobre 2026 non trouvé.
- Pas de grille publique d'un agrégateur SMS marocain (ex. agrégateurs locaux) : demander un devis écrit.
- Règles exactes de validation des modèles WhatsApp (document « template categorization » de Meta non lu).

---

## 3. Règles au Maroc

### Takeaway
Trois sujets lourds : (1) **la loi 09-08 / CNDP** impose une formalité avant de traiter des données (déclaration, ou autorisation préalable pour les données sensibles comme la santé) et **un hébergement ou un fournisseur de visio hors du Maroc est un transfert à l'étranger** à encadrer et déclarer ; (2) un **usage médical** en visio relève du **décret 2-18-378 sur la télémédecine** (modifié en 2021), qui exige un accord puis une autorisation après audit : à exclure du lancement ou traiter à part ; (3) la **loi 31-08** impose information du client et droit de rétractation pour la vente à distance (7 jours selon les commentaires). Tout est à faire valider par un juriste.

### Cited Findings
**Loi 09-08 et CNDP**
- Articles 43 et 44 : transfert vers un État étranger possible seulement si celui-ci assure un niveau de protection suffisant, sinon dérogations/autorisation — [Upsilon Consulting, transfert international](https://upsilon-consulting.com/transfert-international-donnees-personnelles-maroc/) (cabinet de conseil, pas texte officiel)
- Utiliser un service dont les serveurs sont à l'étranger = transfert international ; conseil : régions de datacenter « adéquates », clauses contractuelles types, déclaration du transfert à la CNDP — [Upsilon Consulting](https://upsilon-consulting.com/transfert-international-donnees-personnelles-maroc/)
- La procédure de notification CNDP (document du 24/07/2025) renvoie à des formulaires d'**autorisation préalable** (F112, F113) et de **déclaration normale** (F214) et mentionne l'article 12 de la loi ; le contenu du PDF n'a pas pu être lu (fichier compressé) — [CNDP, Procédure de notification des traitements](https://www.cndp.ma/wp-content/uploads/2025/07/CNDP_Procedure-de-Notification-des-traitements_20250724.pdf)
- Un document CNDP d'août 2026 renvoie aux articles 15, 18 et au chapitre V pour tout transfert de données — [CNDP, août 2026](https://www.cndp.ma/wp-content/uploads/2026/08/CNDP-Les-dix-imperatifs-a-respecter-durant-les-operations-electorales-Fr-20260803-1.pdf)
- Sanctions : amendes de 10 000 à 100 000 MAD pour les entités selon un guide fournisseur ; le transfert illicite à l'étranger peut entraîner des poursuites pénales — [Sent.dm](https://www.sent.dm/resources/morocco-sms-guide) ; [Médias24, 2023](https://medias24.com/2023/07/01/donnees-personnelles-ce-que-prevoit-la-loi-en-cas-de-violations/)
- La CNDP a conclu avec Microsoft des modalités et une procédure accélérée pour les clients marocains d'Office 365 (date de l'accord non vérifiée, 2022 d'après l'URL) — [FNH](https://fnh.ma/article/actualites-marocaines/loi-09-08-la-cndp-et-microsoft-annoncent-des-modalites-operatoires) ; [Le Matin](https://lematin.ma/express/2022/cndp-microsoft-verrouillent-processus-traitement-donnees-caractere-personnel/374309.html)
- Synthèses 2026 utiles : [TelQuel, FAQ protection des données, 10/04/2026](https://telquel.ma/2026/04/10/faq-protection-des-donnees-tout-ce-quil-faut-savoir_1983971) ; [Chambers, Data Protection 2026 Maroc](https://chambers.com/practice-guides/guides/data-protection-privacy-2026/morocco/trends-and-developments). Aucune réforme de la loi 09-08 en vigueur en 2026 trouvée.

**Télémédecine (décret 2-18-378)**
- Décret 2-18-378 du 25 juillet 2018 ; cinq actes : téléconsultation, télé-expertise, télésurveillance, téléassistance, réponse médicale ; pratique soumise à un accord préalable puis à une autorisation après audit de conformité — [Médias24, 14/01/2021](https://medias24.com/2021/01/14/nouvelles-conditions-de-pratique-de-la-telemedecine-au-maroc/)
- Modifié par le décret 2-20-675 (adopté en Conseil de gouvernement le 14/01/2021, BO n° 6957 de février 2021) : définition de la consultation (art. 1) et « données à caractère personnel » à l'article 13 — [Médias24](https://medias24.com/2021/01/14/nouvelles-conditions-de-pratique-de-la-telemedecine-au-maroc/) ; texte consolidé en arabe publié par le ministère de la Justice (version mise en ligne le 13/04/2026) — [Adala, décret 2.18.378](https://adala.justice.gov.ma/api/uploads/2026/04/13/مرسوم%20رقم%202.18.378%20في%20شأن%20الطب%20عن%20بعد-1776081159494.pdf)
- Un projet de loi sur la télémédecine pour mieux protéger les données est évoqué par la presse (date et statut non confirmés) — [FNH](https://www.fnh.ma/article/alaune/telemedecine-un-nouveau-projet-de-loi-pour-mieux-proteger-les-donnees-a-caractere-personnel)
- Un guide grand public (avril 2026) cite un texte 2-21-640 (août 2021) sur les modalités techniques et la sécurité : non confirmé au Bulletin officiel — [LesMRE](https://www.lesmre.com/fr/guides/telemedecine-sante-distance-maroc)

**Loi 31-08 (protection du consommateur)**
- La loi comporte un titre sur la vente à distance et sur internet : obligations d'information et délai de rétractation — [CMS, Flash info Maroc](https://cms.law/fr/mar/legal-updates/flash-info-maroc-le-nouveau-cadre-legislatif-de-la-protection-du-consommateur) ; texte officiel : [Adala, loi 31-08](https://adala.justice.gov.ma/api/uploads/2024/03/01/protection%20de%20consommateur-1709283839988.pdf)
- Délai de rétractation de 7 jours selon un commentaire marocain ; une autre source parle de 7 à 30 jours (art. 36) — non vérifié dans le texte — [Legavox](https://www.legavox.fr/blog/fouad-benseghir/droit-electronique-entretien-avec-journal-21640.htm) ; [SNRTnews](https://snrtnews.com/fr/article/e-commerce-au-maroc-une-croissance-rapide-face-a-une-protection-juridique-encore-limitee)

### Inferences
- **Deux rôles distincts** : le SaaS est probablement « sous-traitant » pour les données des clients de chaque professionnel, et « responsable de traitement » pour ses propres utilisateurs (les professionnels). À faire qualifier par un juriste, car cela décide qui déclare quoi à la CNDP.
- **Hébergement** : un hébergement au Maroc simplifie la question du transfert ; mais la visio gérée (Daily, Zoom, LiveKit Cloud…) et WhatsApp (Meta) font transiter des données hors du Maroc de toute façon : il faudra déclarer ces transferts, et probablement demander une autorisation.
- **Métiers de santé** (thérapeute, psychologue, médecin) : les données de rendez-vous peuvent révéler un état de santé = donnée sensible → autorisation CNDP. Une consultation médicale en visio relève du régime télémédecine (autorisation spécifique du ministère pour les médecins / établissements). Option prudente : au lancement, exclure explicitement les actes médicaux des conditions d'utilisation.
- **Loi 31-08** : vise surtout la relation SaaS ↔ professionnel s'il est un consommateur (souvent non, c'est un professionnel) ; mais le professionnel qui vend ses séances en ligne à des particuliers peut, lui, être concerné (information, annulation). L'outil peut l'aider (politique d'annulation affichée à la réservation).
- **Enregistrement des visios** : aucune source lue spécifique au Maroc ; par prudence, ne pas enregistrer par défaut, et si l'option existe, recueillir l'accord explicite des deux participants et déclarer ce traitement à la CNDP.
- **Conditions d'utilisation** : prévoir CGU + politique de confidentialité en français et arabe (langue à faire confirmer), mention de la déclaration CNDP (numéro de récépissé), consentement aux rappels WhatsApp/SMS.

### Gaps
- Contenu exact de la procédure de notification CNDP 2025 (PDF illisible par l'outil) : cas où l'autorisation préalable est obligatoire, délais, pièces pour le transfert.
- Liste des pays jugés « adéquats » par la CNDP (UE ? États-Unis ?) non trouvée.
- Texte exact de l'article 36 de la loi 31-08 et applicabilité aux services numériques non vérifiés.
- Règles spécifiques sur l'enregistrement des appels vidéo au Maroc : rien trouvé.
- Office des changes (paiement de fournisseurs en dollars par carte d'une société marocaine) : non recherché.

---

## 4. Coûts d'exploitation par professionnel actif

### Takeaway
Ordre de grandeur pour un professionnel « moyen » (40 rendez-vous/mois, dont la moitié en visio, 2 rappels WhatsApp chacun) : **≈ 9 USD ≈ 85 MAD par mois** avec une visio gérée type Daily/Zoom, **≈ 5 USD ≈ 45 MAD** avec LiveKit Cloud. La visio pèse ~80 % du coût variable avec Daily/Zoom ; les rappels SMS internationaux le doubleraient.

### Cited Findings
- Bases de calcul : Daily 0,004 USD/min-participant — [Daily](https://www.daily.co/pricing/video-sdk/) ; Zoom 0,0035 USD/min — [Zoom](https://explore.zoom.us/docs/en-us/video-sdk-rates.html) ; LiveKit 0,0005 USD/min + 0,12 USD/Go — [LiveKit](https://livekit.com/pricing) ; WhatsApp utilitaire Maroc 0,023 USD — [Gupshup](https://partner-docs.gupshup.io/changelog/october-2026)

### Inferences (calculs de ma part)
| Poste (par professionnel et par mois) | Daily / Zoom | LiveKit Cloud | JaaS (Jitsi géré) |
|---|---|---|---|
| Visio : 20 séances × 90 min-participant = 1 800 min | 6,3–7,2 USD | ≈ 0,9 USD + ≈ 2,4 USD de bande passante ≈ 3,3 USD | ≈ 7 USD (21 MAU au palier 99 USD/300 MAU) |
| Rappels : 40 RDV × 2 WhatsApp | 1,84 USD | 1,84 USD | 1,84 USD |
| E-mails + notifications | < 0,1 USD | < 0,1 USD | < 0,1 USD |
| Hébergement applicatif (serveur + base de données mutualisés, hypothèse 0,5–1 USD/pro à partir de quelques centaines de pros) | ~1 USD | ~1 USD | ~1 USD |
| **Total** | **≈ 9–10 USD ≈ 85–90 MAD** | **≈ 6 USD ≈ 55 MAD** | **≈ 10 USD ≈ 90 MAD** |

- Les forfaits fixes (LiveKit Ship 50 USD/mois, Whereby Build 10,99 USD, JaaS 99 USD) pèsent lourd tant qu'il y a peu de professionnels ; à l'inverse, en phase pilote les quotas gratuits (10 000 min Daily/Zoom) rendent la visio presque gratuite.
- Un professionnel sans visio (rappels seuls) coûte ≈ 2–3 USD ≈ 20–30 MAD par mois.
- Pour fixer plus tard un abonnement en dirhams, la marge doit couvrir les coûts fixes non chiffrés ici : support, conformité CNDP (juriste), comptes Apple/Google, frais de passerelle de paiement de l'abonnement.

### Gaps
- Coût d'hébergement applicatif : hypothèse personnelle, aucune source chiffrée consultée (choix d'hébergeur et de pays non faits ; un hébergement au Maroc est généralement plus cher, non vérifié).
- Coût réel de bande passante d'une visio sur mobile (résolution adaptative) non mesuré.

---

## 5. Pièges classiques et bonnes pratiques

### Takeaway
Les rappels réduisent nettement les rendez-vous manqués (de l'ordre de −25 à −40 % dans les études, souvent de méthode faible). Les autres pièges sont surtout techniques : fuseaux horaires (diaspora), connexion instable, synchronisation d'agenda.

### Cited Findings
- Consultations d'ophtalmologie : 11,2 % d'absences avec rappel SMS contre 18,1 % sans (−38 % de risque), étude observationnelle — [BMC Ophthalmology, 2008](https://bmcophthalmol.biomedcentral.com/articles/10.1186/1471-2415-8-9/tables/1)
- Rappels qui indiquent le coût d'un rendez-vous manqué : −32 % d'absences (Behavioural Insights Team, 2015, cité par le gouvernement de Nouvelle-Galles du Sud) — [NSW Behavioural Insights Unit](https://www.nsw.gov.au/departments-and-agencies/behavioural-insights-unit/blog/using-reminders-to-cut-missed-hospital-appointments)
- Projet en soins primaires : absences de 15,9 % à 4,5 % après rappels SMS (avant/après, sans groupe témoin) — [South Dakota State University](https://core.ac.uk/download/215602427.pdf)
- Exemples de modèles de rappels efficaces — [Zocdoc](https://zocdoc.com/resources/blog/article/appointment-reminder-templates-that-reduce-no-shows-text-email)

### Inferences (bonnes pratiques usuelles, non sourcées spécifiquement dans cette recherche)
- **Absences** : rappel la veille + rappel 1–2 h avant ; bouton « confirmer / annuler » dans le rappel pour libérer le créneau ; politique d'annulation affichée à la réservation ; historique des absences visible du professionnel.
- **Fuseaux horaires** : stocker les heures en UTC, afficher dans le fuseau du client (détecté par le navigateur) et du professionnel ; écrire le fuseau en clair dans chaque rappel (« 18 h, heure du Maroc »). Attention : le Maroc est en UTC+1 toute l'année sauf pendant le ramadan (retour à UTC+0) — changement à date variable, source non consultée ici, à vérifier ; c'est un piège connu pour les clients de la diaspora en Europe/Canada.
- **Connexion instable** : tester caméra/micro avant la séance (page de test), proposer de passer en audio seul, lien de reconnexion dans le rappel, prévoir le numéro de téléphone du professionnel en secours.
- **Google Agenda** : synchronisation dans les deux sens (créneaux occupés lus depuis Google pour éviter les doubles réservations, rendez-vous écrits dans Google) ; demande des autorisations Google (procédure de vérification de l'appli par Google pour certains accès, non vérifiée ici).
- **Ouvrir la visio en un geste** : lien unique dans le rappel, qui ouvre la salle dans le navigateur sans compte ni installation ; demander l'accès caméra/micro avec une explication simple.

### Gaps
- Aucune étude trouvée sur le taux d'absence au Maroc ni sur l'efficacité des rappels WhatsApp spécifiquement.
- Règle exacte du changement d'heure marocain pendant le ramadan 2027 non vérifiée.
- Retours d'expérience d'équipes ayant construit un outil de rendez-vous au Maroc : non trouvés.
