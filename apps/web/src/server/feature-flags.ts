import { DEFAULT_IS_VIDEO_VISIBLE } from "@rdv/domain";
import { PRODUCT_DOMAIN } from "../seo/site";

/**
 * Interrupteurs des fonctions construites mais encore cachées (ADR 008, point 6). Lus par le serveur à chaque
 * requête, jamais figés dans le JavaScript du navigateur (pas de `NEXT_PUBLIC_`) : changer la variable sur
 * l'hébergeur suffit, après un redémarrage, sans nouvelle version. Les composants du navigateur reçoivent la
 * valeur par leurs propriétés.
 */

type Environment = Readonly<Record<string, string | undefined>>;

/**
 * Valeur de l'interrupteur `AGENDA_VIEWS_VISIBLE` quand la variable est absente ou illisible : **vrai** depuis le
 * ticket 016-c, qui rend le sélecteur visible (rien à saisir sur l'hébergeur). La variable reste un filet :
 * `AGENDA_VIEWS_VISIBLE=false` sur l'hébergeur cache le sélecteur après un redémarrage, sans nouvelle version.
 */
export const AGENDA_VIEWS_VISIBLE_DEFAULT = true;

/** Lit un interrupteur : `"true"` → allumé, `"false"` → éteint, sinon la valeur par défaut écrite dans le code. */
function readSwitch(value: string | undefined, fallback: boolean): boolean {
  if (value === "true") return true;
  if (value === "false") return false;
  return fallback;
}

/**
 * Sélecteur Jour / Semaine / Mois de l'agenda, mémoire par appareil (cookie `agendaView`) et `?view=` de
 * l'adresse (fiche 016, « Comment la fonction reste cachée »). Éteint : l'agenda est toujours en « Jour ».
 */
export function areAgendaViewsVisible(environment: Environment = process.env): boolean {
  return readSwitch(environment.AGENDA_VIEWS_VISIBLE, AGENDA_VIEWS_VISIBLE_DEFAULT);
}

/**
 * Valeur de l'interrupteur `REMINDERS_VISIBLE` quand la variable est absente ou illisible : **faux**, et il le reste
 * (décision de l'architecte du 2026-12-16, ticket 018). La variable est posée à `true` sur l'hébergeur **seulement en
 * même temps que `WHATSAPP_MODE=real`** (recette au 021-z, production au 028) : l'écran ne promet un message que s'il
 * part vraiment (S-046). En local et sur le deuxième serveur des tests de bout en bout, elle peut être allumée.
 */
export const REMINDERS_VISIBLE_DEFAULT = false;

/**
 * Ce que les écrans disent des messages WhatsApp (ticket 018 : aperçu du message d'annulation et phrases d'envoi sur
 * P6 ; ticket 021-f : carte « Messages WhatsApp »). Éteint : « Pensez à prévenir {client} vous-même. », sans aperçu.
 * Ne règle pas l'envoi : la tâche planifiée ne lit pas cet interrupteur (ticket 021-c) ; ne lit pas `WHATSAPP_MODE`.
 */
export function areRemindersVisible(environment: Environment = process.env): boolean {
  return readSwitch(environment.REMINDERS_VISIBLE, REMINDERS_VISIBLE_DEFAULT);
}

/**
 * Valeur de l'interrupteur `VIDEO_VISIBLE` quand la variable est absente ou illisible : **faux** (fiche 022, « Comment
 * la fonction reste cachée »), la même valeur que celle du choix du modèle de rappel (`DEFAULT_IS_VIDEO_VISIBLE` du
 * domaine). Posée à `true` sur l'hébergeur au ticket 022-z, avec le vrai service de visio.
 */
export const VIDEO_VISIBLE_DEFAULT = DEFAULT_IS_VIDEO_VISIBLE;

/**
 * La visio (ticket 022) : écran C5 `/visio/{jeton}`, entrée du professionnel `/pro/rendez-vous/{id}/visio` et route
 * `POST /api/visio/entree` (ticket 022-c). Éteint : ces adresses répondent « introuvable ».
 */
export function isVideoVisible(environment: Environment = process.env): boolean {
  return readSwitch(environment.VIDEO_VISIBLE, VIDEO_VISIBLE_DEFAULT);
}

/**
 * Valeur de l'interrupteur `STAGING_MANAGE_LINK_VISIBLE` quand la variable est absente ou illisible : **faux**
 * (ticket 044, décision 49). Lecture stricte : seule la valeur exacte `"true"` l'allume.
 */
export const STAGING_MANAGE_LINK_VISIBLE_DEFAULT = false;

/** Branche Git suivie par la recette sur Render (architecture, partie 12.2 ; la production suivra `main`). */
const STAGING_GIT_BRANCH = "develop";

/** Hôtes du produit en production : l'interrupteur de recette n'y a jamais d'effet. */
const PRODUCTION_HOSTS: readonly string[] = [PRODUCT_DOMAIN, `www.${PRODUCT_DOMAIN}`];

/** Le refus n'est écrit qu'une fois par processus dans le journal (ticket 044, choix 2). */
let hasReportedStagingRefusal = false;

/** Vrai si l'adresse désigne le domaine du produit. Adresse absente ou illisible : faux. */
function isProductionUrl(value: string | undefined): boolean {
  if (!value) return false;
  try {
    const host = new URL(value).hostname.toLowerCase().replace(/\.$/, "");
    return PRODUCTION_HOSTS.includes(host);
  } catch {
    return false;
  }
}

/** Raison du refus d'un interrupteur de recette allumé, ou `null` s'il est autorisé ici. */
function stagingRefusal(environment: Environment): "domaine" | "branche" | null {
  if (isProductionUrl(environment.SITE_URL) || isProductionUrl(environment.BETTER_AUTH_URL)) return "domaine";
  if (environment.RENDER === "true" && environment.RENDER_GIT_BRANCH !== STAGING_GIT_BRANCH) return "branche";
  return null;
}

/**
 * **Recette seulement** (ticket 044, décision 49) : lien « Ouvrir la page de votre rendez-vous » de l'écran C3,
 * qui crée un lien `MANAGE` et ouvre C4, pour essayer la visio à deux sans rappel WhatsApp. Vrai seulement si
 * les trois conditions sont réunies :
 * 1. `STAGING_MANAGE_LINK_VISIBLE` vaut exactement `"true"` ;
 * 2. ni `SITE_URL` ni `BETTER_AUTH_URL` ne désignent `rendo.ma` ou `www.rendo.ma` ;
 * 3. sur Render (`RENDER=true`), la branche du service (`RENDER_GIT_BRANCH`) est `develop`. Hors Render (poste,
 *    CI, tests de bout en bout), cette condition ne s'applique pas.
 *
 * Allumé mais refusé (2 ou 3) : éteint, et une seule erreur par processus dans le journal, sans aucune valeur.
 * Jamais de refus au démarrage : la production ne tombe pas pour une variable mal posée. Lu par la page C3 **et**
 * par son action serveur.
 */
export function isStagingManageLinkEnabled(environment: Environment = process.env): boolean {
  if (environment.STAGING_MANAGE_LINK_VISIBLE !== "true") return STAGING_MANAGE_LINK_VISIBLE_DEFAULT;
  const refusal = stagingRefusal(environment);
  if (!refusal) return true;
  if (!hasReportedStagingRefusal) {
    hasReportedStagingRefusal = true;
    console.error(
      "STAGING_MANAGE_LINK_VISIBLE ignoré : réservé à la recette (branche ou domaine de production).",
      { condition: refusal },
    );
  }
  return false;
}

/**
 * Valeur de l'interrupteur `CLIENT_ACCOUNT_VISIBLE` quand la variable est absente ou illisible : **faux** (fiche 027,
 * « Comment la fonction reste cachée »), jusqu'au ticket 027-z qui rend le compte client visible.
 */
export const CLIENT_ACCOUNT_VISIBLE_DEFAULT = false;

/**
 * Le compte client (fiche 027) : écran C6 `/connexion` (ticket 027-a) et « Mes rendez-vous » `/mes-rendez-vous`
 * (027-b). Éteint : ces adresses répondent « introuvable » et C3 ne propose pas de créer un compte. Lu par la page
 * **et** par son action serveur.
 */
export function isClientAccountVisible(environment: Environment = process.env): boolean {
  return readSwitch(environment.CLIENT_ACCOUNT_VISIBLE, CLIENT_ACCOUNT_VISIBLE_DEFAULT);
}

/**
 * Valeur de l'interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` quand la variable est absente ou illisible : **faux** (fiche
 * 040), jusqu'au ticket 040-z qui rend visible la connexion du professionnel par WhatsApp.
 */
export const PRO_WHATSAPP_LOGIN_VISIBLE_DEFAULT = false;

/**
 * La connexion du professionnel par WhatsApp (fiche 040). Ticket 040-a : allumé, le numéro saisi sur P2 est prouvé
 * par un code WhatsApp et la mise en route exige un numéro prouvé (`getProOnboardingStep`, `isPhoneProofRequired`).
 * Éteint : P2 exactement comme au ticket 009 (numéro déclaré). Lu par la garde des pages `/pro/…`, par P2 **et** par
 * son action serveur.
 */
export function isProWhatsAppLoginVisible(environment: Environment = process.env): boolean {
  return readSwitch(environment.PRO_WHATSAPP_LOGIN_VISIBLE, PRO_WHATSAPP_LOGIN_VISIBLE_DEFAULT);
}
