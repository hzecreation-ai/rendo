import { getDb } from "@rdv/db";
import { type AuthCodeDelivery, isAuthCodeDeliveryId } from "@rdv/domain";
import { notFound } from "next/navigation";
import { readWhatsAppCodeDelivery } from "./whatsapp-code-delivery";

/** Ce que l'écran exige pour qu'on lui dise l'état d'un envoi. */
export interface WhatsAppCodeDeliveryAccess {
  /** Interrupteur de l'écran, relu à chaque demande : éteint → « introuvable », comme l'écran. */
  isScreenVisible: boolean;
  /**
   * Session que demande déjà l'écran (P2 et P9 : professionnel connecté ; C7 : compte client connecté). Absente
   * (C6, P1) : écran ouvert sans session. Session perdue : `UNKNOWN`, sans redirection (la demande part en arrière-
   * plan ; l'envoi suivant du formulaire mène à la connexion, comme aujourd'hui).
   */
  hasSession?: () => Promise<boolean>;
}

/**
 * Lecture commune des actions d'état de l'envoi d'un code WhatsApp (ticket 027-f, CA3 ; mise en commun au ticket 056,
 * CA4) : C6, P1, P2, P9 et C7 ont chacune leur action serveur, qui relit son interrupteur et sa session puis appelle
 * cette fonction. Reçoit l'identifiant opaque venu du navigateur et ne rend qu'un des cinq états (`PENDING`,
 * `DELIVERED`, `NO_WHATSAPP`, `FAILED`, `UNKNOWN`) : ni numéro, ni identifiant de Meta. Un identifiant mal formé (ou
 * d'un autre type) donne `UNKNOWN` sans lire la base.
 */
export async function checkWhatsAppCodeDelivery(
  deliveryId: unknown,
  access: WhatsAppCodeDeliveryAccess,
): Promise<AuthCodeDelivery> {
  if (!access.isScreenVisible) notFound();
  if (!isAuthCodeDeliveryId(deliveryId)) return "UNKNOWN";
  if (access.hasSession && !(await access.hasSession())) return "UNKNOWN";
  return readWhatsAppCodeDelivery(getDb(), deliveryId, new Date());
}
