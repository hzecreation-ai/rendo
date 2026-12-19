import type { ClientAccountDeletionOutcome } from "@rdv/db";
import { describe, expect, it, vi } from "vitest";
import {
  CLIENT_ACCOUNT_DELETED_PATH,
  type DeleteClientAccountServices,
  isDeleteClientAccountConfirmRequested,
  runClientAccountDeletion,
  withDeleteConfirmClosed,
  withDeleteConfirmOpen,
} from "./delete-client-account-flow";

// Ticket 027-c : décision de l'action « Oui, supprimer mon compte » et adresses de la confirmation sans JavaScript.

function services(
  deleteAccount: () => Promise<ClientAccountDeletionOutcome>,
): DeleteClientAccountServices & { clearSessionCookies: ReturnType<typeof vi.fn>; logs: unknown[][] } {
  const logs: unknown[][] = [];
  return {
    deleteAccount,
    clearSessionCookies: vi.fn(async () => {}),
    logError: (...args) => {
      logs.push(args);
    },
    logs,
  };
}

describe("runClientAccountDeletion", () => {
  it("compte supprimé : cookies effacés, page « Votre compte est supprimé »", async () => {
    const deps = services(async () => ({ kind: "DELETED", detachedCount: 3 }));
    expect(await runClientAccountDeletion(deps)).toEqual({
      kind: "deleted",
      path: CLIENT_ACCOUNT_DELETED_PATH,
    });
    expect(deps.clearSessionCookies).toHaveBeenCalledOnce();
  });

  it("second envoi (compte déjà parti) : même suite qu'une réussite", async () => {
    const deps = services(async () => ({ kind: "GONE", detachedCount: 0 }));
    expect(await runClientAccountDeletion(deps)).toEqual({
      kind: "deleted",
      path: CLIENT_ACCOUNT_DELETED_PATH,
    });
    expect(deps.clearSessionCookies).toHaveBeenCalledOnce();
  });

  it("CA4 : compte qui porte un espace professionnel, refusé, cookies gardés, pas de page d'après", async () => {
    const deps = services(async () => ({ kind: "PROFESSIONAL_ACCOUNT", detachedCount: 0 }));
    expect(await runClientAccountDeletion(deps)).toEqual({ kind: "refused" });
    expect(deps.clearSessionCookies).not.toHaveBeenCalled();
  });

  it("échec de la base : l'encadré reste ouvert avec l'erreur, cookies gardés, journal sans détail", async () => {
    const deps = services(async () => {
      throw new Error("+212612345678 introuvable");
    });
    expect(await runClientAccountDeletion(deps)).toEqual({ kind: "failed" });
    expect(deps.clearSessionCookies).not.toHaveBeenCalled();
    expect(JSON.stringify(deps.logs)).not.toContain("612345678");
  });
});

describe("adresses de la confirmation (critère 14, sans JavaScript)", () => {
  it("`?supprimer` ouvre la confirmation", () => {
    expect(isDeleteClientAccountConfirmRequested({ supprimer: "" })).toBe(true);
    expect(isDeleteClientAccountConfirmRequested({})).toBe(false);
  });

  it("ouvre et referme en gardant les autres paramètres de C7", () => {
    expect(withDeleteConfirmOpen("/mes-rendez-vous")).toBe("/mes-rendez-vous?supprimer");
    expect(withDeleteConfirmOpen("/mes-rendez-vous?passes=40")).toBe("/mes-rendez-vous?passes=40&supprimer");
    expect(withDeleteConfirmOpen("/mes-rendez-vous?supprimer")).toBe("/mes-rendez-vous?supprimer");
    expect(withDeleteConfirmClosed("/mes-rendez-vous?passes=40&supprimer=")).toBe(
      "/mes-rendez-vous?passes=40",
    );
    expect(withDeleteConfirmClosed("/mes-rendez-vous?supprimer")).toBe("/mes-rendez-vous");
  });
});
