// Compte du professionnel connecté et écran P2 « Votre profil » (ticket 009 ; ADR 005, complément 2).
//
// Toutes ces fonctions partent de l'identifiant du compte de la **session** (jamais d'un paramètre envoyé par le
// navigateur) et ne lisent ni `Client` ni `Appointment`. Le numéro saisi sur P2 est **déclaré** : il est écrit
// seulement dans `Professional.declaredPhoneE164`, jamais dans `User.phoneNumber`, que la connexion par WhatsApp
// lit (sinon un code reçu par le vrai titulaire du numéro ouvrirait ce compte).
import {
  type Locale,
  generateShortSlug,
  isAssignableSlug,
  needsNewSlug,
  pickFreeSlug,
  slugBaseFromName,
} from "@rdv/domain";
import type { DbClient } from "./client";
import { PhoneTakenError, isUniqueViolationError } from "./errors";
import type { Prisma, Professional } from "./generated/prisma/client";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ce que la garde des pages `/pro/…` doit savoir du compte connecté, lu en une seule requête. */
export interface ProAccount {
  /** Nom du compte (donné par Google au ticket 013 ; vide après un code e-mail) : prérempli sur P2. */
  userName: string;
  /** Adresse prouvée (code e-mail ou Google). */
  hasProvenEmail: boolean;
  /** Numéro prouvé par un code WhatsApp (`User.phoneNumber`, toujours vérifié par contrainte de la base). */
  hasProvenPhone: boolean;
  /** Ce numéro prouvé (E.164), ou `null` : montré en lecture seule sur P2 (ticket 040-a, CA6). */
  provenPhoneE164: string | null;
  /** Profil du professionnel, `null` tant que P2 n'a pas été enregistré. */
  professional: Professional | null;
}

/** Compte connecté et son profil, ou `null` si le compte n'existe pas. */
export async function findProAccountByUserId(db: DbClient, userId: string): Promise<ProAccount | null> {
  if (!UUID_PATTERN.test(userId)) return null;
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      emailVerified: true,
      phoneNumber: true,
      phoneNumberVerified: true,
      professional: true,
    },
  });
  if (!user) return null;
  const provenPhoneE164 = user.phoneNumberVerified === true ? user.phoneNumber : null;
  return {
    userName: user.name,
    hasProvenEmail: user.emailVerified,
    hasProvenPhone: provenPhoneE164 !== null,
    provenPhoneE164,
    professional: user.professional,
  };
}

/**
 * Vrai si la suppression du compte de cette personne est en cours (ticket 036, CA3) : la connexion est alors
 * refusée, après la preuve de l'adresse (code e-mail ou Google), sans créer de session.
 */
export async function isAccountDeletionRequested(db: DbClient, userId: string): Promise<boolean> {
  if (!UUID_PATTERN.test(userId)) return false;
  const count = await db.professional.count({ where: { userId, deletionRequestedAt: { not: null } } });
  return count > 0;
}

/**
 * Supprime les sessions d'un compte dont la suppression est en cours (ticket 036, CA3) : filet de la garde des
 * pages `/pro/…`, pour une session ouverte au même instant que la demande. Sans effet sur un autre compte.
 */
export async function endSessionsOfDeletingAccount(db: DbClient, userId: string): Promise<void> {
  if (!(await isAccountDeletionRequested(db, userId))) return;
  await db.session.deleteMany({ where: { userId } });
}

/**
 * Vrai si ce numéro appartient déjà à un **autre** compte : numéro prouvé d'un autre `User`, ou numéro déclaré d'un
 * autre professionnel (ADR 005, complément 2, point 3). Le professionnel qui renvoie P2 avec son propre numéro
 * n'est pas refusé.
 */
export async function isPhoneTakenByAnotherAccount(
  db: DbClient,
  userId: string,
  phoneE164: string,
): Promise<boolean> {
  const [provenElsewhere, declaredElsewhere] = await Promise.all([
    db.user.count({ where: { phoneNumber: phoneE164, NOT: { id: userId } } }),
    db.professional.count({ where: { declaredPhoneE164: phoneE164, NOT: { userId } } }),
  ]);
  return provenElsewhere + declaredElsewhere > 0;
}

/**
 * Efface le numéro **déclaré** du professionnel de ce compte (ticket 040-a, CA3) : appelé juste après la preuve de
 * son numéro sur P2, qui l'écrit dans `User.phoneNumber`. Sans effet sur un autre compte, ni sans profil.
 */
export async function clearDeclaredPhone(db: DbClient, userId: string): Promise<void> {
  if (!UUID_PATTERN.test(userId)) return;
  await db.professional.updateMany({
    where: { userId, declaredPhoneE164: { not: null } },
    data: { declaredPhoneE164: null },
  });
}

/** Ce que P2 enregistre (déjà normalisé et vérifié par `@rdv/domain`). */
export interface ProfessionalProfileInput {
  displayName: string;
  profession: string;
  /**
   * Numéro déclaré, au format international (`+2126…`, `+2127…`). Absent (ticket 040-a, interrupteur
   * `PRO_WHATSAPP_LOGIN_VISIBLE` allumé) : seuls le nom et le métier sont enregistrés, le numéro déclaré reste tel
   * qu'il était et aucun contrôle « déjà pris » n'est fait (le numéro sera écrit à la preuve, dans `User`).
   */
  declaredPhoneE164?: string;
  /** Langue de l'interface au moment de l'inscription (ticket 009, CA5) ; ignorée si le profil existe déjà. */
  locale: Locale;
}

/** Résultat de P2 : le profil enregistré, et s'il vient d'être créé (lien de réservation créé à ce moment). */
export interface SavedProfessionalProfile {
  professional: Professional;
  isCreated: boolean;
}

/** Nombre d'essais si deux professionnels prennent le même lien au même instant. */
const MAX_SLUG_ATTEMPTS = 5;

/**
 * Enregistre P2 pour le compte `userId` :
 * - pas encore de profil : le crée, avec son lien de réservation (`slug`) tiré du nom, unique (ticket 009, CA4) ;
 *   fuseau `Africa/Casablanca`, thème `CLAY` (valeurs par défaut de la base), langue de l'interface (CA5) ;
 * - profil déjà là (compte créé avant le numéro, ou mise en route interrompue) : met à jour le nom, le métier et
 *   le numéro ; le lien ne change jamais (architecture, partie 5.5).
 *
 * `PhoneTakenError` si le numéro appartient déjà à un autre compte, y compris quand deux enregistrements
 * simultanés se le disputent (contrainte d'unicité de la base). `randomIndex(n)` : entier de 0 à n − 1, pour un
 * lien tiré au hasard (nom sans lettre latine).
 */
export async function saveProfessionalProfile(
  db: DbClient,
  userId: string,
  input: ProfessionalProfileInput,
  randomIndex: (size: number) => number,
): Promise<SavedProfessionalProfile> {
  if (!UUID_PATTERN.test(userId)) throw new Error("Identifiant de compte invalide.");
  const { declaredPhoneE164 } = input;

  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt += 1) {
    if (declaredPhoneE164 && (await isPhoneTakenByAnotherAccount(db, userId, declaredPhoneE164))) {
      throw new PhoneTakenError();
    }
    try {
      // `await` : une violation d'unicité doit être rattrapée ici.
      return await db.$transaction((tx) => saveProfileOnce(tx, userId, input, randomIndex));
    } catch (error) {
      // Violation d'unicité : numéro pris entre-temps (on le redit au tour suivant), lien pris entre-temps (on en
      // choisit un autre), ou profil créé entre-temps par un double envoi (on le met à jour).
      if (!isUniqueViolationError(error)) throw error;
    }
  }
  if (declaredPhoneE164 && (await isPhoneTakenByAnotherAccount(db, userId, declaredPhoneE164))) {
    throw new PhoneTakenError();
  }
  throw new Error("Le lien de réservation n'a pas pu être créé.");
}

/**
 * Un essai d'enregistrement, dans une transaction. Profil déjà là : sa ligne est verrouillée **avant** de décider du
 * lien, pour que la correction du nom, l'enregistrement des créneaux et l'affichage du lien passent l'un après l'autre
 * (ticket 060). Nom et lien sont écrits ensemble.
 */
async function saveProfileOnce(
  tx: Prisma.TransactionClient,
  userId: string,
  input: ProfessionalProfileInput,
  randomIndex: (size: number) => number,
): Promise<SavedProfessionalProfile> {
  const { displayName, profession, declaredPhoneE164, locale } = input;
  const [locked] = await tx.$queryRaw<LockedProfile[]>`
    SELECT "id", "displayName", "slug", "isSlugFollowingName"
    FROM "Professional" WHERE "userId" = ${userId}::uuid FOR UPDATE`;
  if (!locked) {
    const slug = await chooseFreeSlug(tx, displayName, randomIndex);
    const professional = await tx.professional.create({
      data: { userId, displayName, profession, declaredPhoneE164, slug, locale, isSlugFollowingName: true },
    });
    return { professional, isCreated: true };
  }
  const slug = (await canSlugChange(tx, locked, displayName))
    ? await chooseFreeSlug(tx, displayName, randomIndex, locked.slug)
    : undefined;
  const professional = await tx.professional.update({
    where: { id: locked.id },
    data: { displayName, profession, declaredPhoneE164, slug },
  });
  return { professional, isCreated: false };
}

type LockedProfile = Pick<Professional, "id" | "displayName" | "slug" | "isSlugFollowingName">;

/**
 * Le lien ne change que pendant la mise en route. « Aucun créneau » est un filet : pendant une mise en ligne, la version
 * précédente enregistre des créneaux sans figer le lien.
 */
async function canSlugChange(
  tx: Prisma.TransactionClient,
  current: LockedProfile,
  newName: string,
): Promise<boolean> {
  if (!current.isSlugFollowingName || !needsNewSlug(current.displayName, newName)) return false;
  return (await tx.weeklyAvailability.count({ where: { professionalId: current.id } })) === 0;
}

/**
 * Premier lien libre tiré du nom (`nadia-tazi`, puis `nadia-tazi-2`…), sinon un lien court tiré au hasard. Les
 * liens déjà pris qui commencent comme le nom sont lus en une seule requête. `ownSlug` : lien actuel du professionnel
 * qui corrige son nom, qui ne compte pas comme pris.
 */
async function chooseFreeSlug(
  db: Prisma.TransactionClient,
  displayName: string,
  randomIndex: (size: number) => number,
  ownSlug?: string,
): Promise<string> {
  const base = slugBaseFromName(displayName);
  if (base !== "") {
    const taken = await db.professional.findMany({
      where: { slug: { startsWith: base } },
      select: { slug: true },
    });
    const slug = pickFreeSlug(
      displayName,
      new Set(taken.map((row) => row.slug).filter((taken) => taken !== ownSlug)),
    );
    if (slug) return slug;
  }
  // 31 × 31⁷ liens possibles : un lien déjà pris deux fois de suite est en pratique impossible.
  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt += 1) {
    const slug = generateShortSlug(randomIndex);
    if (isAssignableSlug(slug) && (await db.professional.count({ where: { slug } })) === 0) return slug;
  }
  throw new Error("Aucun lien court libre trouvé.");
}
