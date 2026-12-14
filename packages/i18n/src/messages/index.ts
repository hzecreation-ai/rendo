import type { AppLocale } from "../locales";
import arCommon from "./ar/common.json";
import arSampleElements from "./ar/sampleElements.json";
import frCommon from "./fr/common.json";
import frSampleElements from "./fr/sampleElements.json";

/**
 * Messages de l'interface, un fichier par écran (espace de noms) et par langue : `messages/fr/<écran>.json`
 * et `messages/ar/<écran>.json`. Deux tickets menés en parallèle écrivent ainsi dans des fichiers différents ;
 * ils n'ajoutent chacun qu'une ligne par langue ci-dessous (une ligne par écran, rangées par ordre alphabétique).
 *
 * Le français sert de référence pour les types ; `messages.test.ts` vérifie que l'arabe a exactement les mêmes clés
 * et que chaque fichier du dossier est bien déclaré ici.
 */
const fr = {
  common: frCommon,
  sampleElements: frSampleElements,
};

export type Messages = typeof fr;

const ar: Messages = {
  common: arCommon,
  sampleElements: arSampleElements,
};

export const MESSAGES: Record<AppLocale, Messages> = { fr, ar };
