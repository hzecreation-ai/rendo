import { type DbClient, getDb, getProfessionalSubscription, hasSentPaymentInstructions } from "@rdv/db";
import { type SubscriptionStatus, isSubscriptionShown } from "@rdv/domain";
import { readSubscriptionConfig } from "./subscription-config";

/**
 * Abonnement montré au professionnel connecté (ticket 059-j) : l'appelant donne l'identifiant tiré de la session.
 * - `HIDDEN` : abonnement pas ouvert et compte non suspendu, rien n'existe (CA6) ;
 * - `FAILED` : lecture impossible (CA8). Avant l'ouverture, elle vaut `HIDDEN` : une panne ne révèle pas la fonction.
 */
export type ShownSubscription =
  { kind: "HIDDEN" } | { kind: "FAILED" } | { kind: "SHOWN"; status: SubscriptionStatus };

type Environment = Readonly<Record<string, string | undefined>>;

interface ReadOptions {
  db?: DbClient;
  environment?: Environment;
}

/** État pour les Réglages, l'agenda et « Votre lien ». Ne lève jamais : ces écrans s'affichent sans lui. */
export async function readShownSubscription(
  professionalId: string,
  now: Date,
  { db = getDb(), environment = process.env }: ReadOptions = {},
): Promise<ShownSubscription> {
  const opening = readSubscriptionConfig(environment, now);
  try {
    const status = await getProfessionalSubscription(db, professionalId, opening, now);
    return status !== null && isSubscriptionShown(status.state)
      ? { kind: "SHOWN", status }
      : { kind: "HIDDEN" };
  } catch (error) {
    return failure(error, opening.isOpen);
  }
}

/** Le même, avec ce que la page « Votre abonnement » dit des consignes de paiement (CA3). */
export async function readSubscriptionPage(
  professionalId: string,
  now: Date,
  options: ReadOptions = {},
): Promise<
  | Exclude<ShownSubscription, { kind: "SHOWN" }>
  | { kind: "SHOWN"; status: SubscriptionStatus; hasSentInstructions: boolean }
> {
  const shown = await readShownSubscription(professionalId, now, options);
  if (shown.kind !== "SHOWN") return shown;
  const { dueOn } = shown.status;
  try {
    const hasSentInstructions =
      dueOn !== null && (await hasSentPaymentInstructions(options.db ?? getDb(), professionalId, dueOn));
    return { ...shown, hasSentInstructions };
  } catch (error) {
    return failure(error, true);
  }
}

function failure(error: unknown, isOpen: boolean): { kind: "FAILED" } | { kind: "HIDDEN" } {
  console.error("Abonnement du professionnel : lecture impossible", { name: (error as Error | null)?.name });
  return { kind: isOpen ? "FAILED" : "HIDDEN" };
}
