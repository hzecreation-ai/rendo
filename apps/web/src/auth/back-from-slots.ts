// Sans dépendance au serveur : importé aussi par le formulaire de P2, qui tourne dans le navigateur.

/**
 * Paramètre d'adresse posé par « Retour » de P3 vers P2 (ticket 010) : `/pro/profil?depuis=creneaux`. Repris par
 * le formulaire de P2 dans un champ caché, pour que l'action du serveur l'accepte aussi.
 */
export const BACK_FROM_SLOTS_PARAM = "depuis";
export const BACK_FROM_SLOTS_VALUE = "creneaux";
