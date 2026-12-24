// État d'envoi des codes de connexion WhatsApp (ticket 027-f ; avis de l'architecte du 2026-12-19, partie 2).
//
// Aucune donnée de `Client` ni d'`Appointment` n'est lue ici. Le numéro n'entre jamais dans cette table : l'appelant
// fournit son empreinte HMAC (`phoneKey`), calculée avec une clé du serveur. L'identifiant du message chez Meta, qui
// contient un numéro en base64, n'y entre que par son empreinte, calculée ici (BUG-031). L'identifiant de ligne (UUID tiré au
// hasard par la base) est le seul repère rendu au navigateur ; il ne donne accès qu'à l'état de l'envoi.
import {
  AUTH_CODE_MESSAGE_RETENTION_MS,
  type AuthCodeMessageStatus,
  isAuthCodeDeliveryId,
} from "@rdv/domain";
import type { DbClient } from "./client";
import { hashWhatsAppMessageId } from "./whatsapp-message-id";

/** État d'un envoi tel que l'écran du code peut le connaître : ni numéro, ni code, ni identifiant de Meta. */
export interface AuthCodeMessageState {
  status: AuthCodeMessageStatus;
  errorCode: string | null;
  createdAt: Date;
}

const STATE_SELECT = { status: true, errorCode: true, createdAt: true } as const;

/**
 * Code accepté par Meta (ticket 027-f, CA1) : une ligne par message, gardée 24 heures. Renvoie son identifiant
 * opaque, que l'écran du code utilise pour demander l'état. `hashKey` : la même que pour le webhook, qui retrouve la
 * ligne par l'empreinte de l'identifiant de Meta (BUG-031).
 */
export async function recordAuthCodeMessage(
  db: DbClient,
  hashKey: string,
  sent: { waMessageId: string; phoneKey: string; sentAt: Date },
): Promise<string> {
  const row = await db.authCodeMessage.create({
    data: {
      waMessageId: hashWhatsAppMessageId(hashKey, sent.waMessageId),
      phoneKey: sent.phoneKey,
      createdAt: sent.sentAt,
      expiresAt: new Date(sent.sentAt.getTime() + AUTH_CODE_MESSAGE_RETENTION_MS),
    },
    select: { id: true },
  });
  return row.id;
}

/**
 * État d'un envoi par son identifiant opaque (CA3). `null` si l'identifiant n'a pas la forme d'un UUID, n'existe pas
 * ou a expiré : on ne dit pas pourquoi.
 */
export async function findAuthCodeMessageState(
  db: DbClient,
  id: string,
  now: Date,
): Promise<AuthCodeMessageState | null> {
  if (!isAuthCodeDeliveryId(id)) return null;
  return db.authCodeMessage.findFirst({ where: { id, expiresAt: { gt: now } }, select: STATE_SELECT });
}

/** Dernier envoi encore gardé pour ce numéro (par son empreinte), ou `null` (CA4). */
export async function findLatestAuthCodeMessageState(
  db: DbClient,
  phoneKey: string,
  now: Date,
): Promise<AuthCodeMessageState | null> {
  return db.authCodeMessage.findFirst({
    where: { phoneKey, expiresAt: { gt: now } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: STATE_SELECT,
  });
}

/** Purge quotidienne (CA5) : efface les lignes dont l'échéance est passée ; renvoie leur nombre seulement. */
export async function deleteExpiredAuthCodeMessages(db: DbClient, now: Date): Promise<number> {
  const { count } = await db.authCodeMessage.deleteMany({ where: { expiresAt: { lte: now } } });
  return count;
}
