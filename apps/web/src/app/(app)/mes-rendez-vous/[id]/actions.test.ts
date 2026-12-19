import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { joinVideoAction, replyAction } from "./actions";

// Revue + QA du ticket 027-b : les actions de C4 ouvert depuis « Mes rendez-vous » passent par la garde du compte
// client (interrupteur, session) et par `forClientAccount` avec l'utilisateur **de la session** ; l'identifiant vient
// des arguments liés par la page, jamais d'un champ du formulaire. Sans base : la porte de lecture est simulée, son
// filtrage est testé dans `packages/db/src/client-account.int.test.ts`.
const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  forClientAccount: vi.fn(),
  applyReply: vi.fn(),
  createJoinVideoLink: vi.fn(),
  notify: vi.fn(),
}));

vi.mock("@rdv/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getDb: () => ({}),
  forClientAccount: mocks.forClientAccount,
}));
vi.mock("../../../../auth/server", () => ({ getSessionUser: mocks.getSessionUser }));
vi.mock("../../../../server/push/pro-push-notifier", () => ({
  notifyProfessionalAfterResponse: mocks.notify,
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  redirect: (path: string) => {
    throw new Error(`REDIRECT ${path}`);
  },
}));

const SESSION_USER = { id: randomUUID() };
const APPOINTMENT_ID = randomUUID();

/** Envoi avec JavaScript (`js=1`) : l'action rend l'adresse au lieu de rediriger. */
function withJs(): FormData {
  const formData = new FormData();
  formData.set("js", "1");
  // Un identifiant glissé dans le formulaire n'est jamais lu.
  formData.set("appointmentId", randomUUID());
  return formData;
}

beforeEach(() => {
  vi.stubEnv("CLIENT_ACCOUNT_VISIBLE", "true");
  vi.stubEnv("VIDEO_VISIBLE", "true");
  mocks.getSessionUser.mockResolvedValue(SESSION_USER);
  mocks.forClientAccount.mockReturnValue({
    applyReply: mocks.applyReply,
    createJoinVideoLink: mocks.createJoinVideoLink,
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("actions de C4 ouvert depuis « Mes rendez-vous » (027-b, revue + QA)", () => {
  it("interrupteur éteint : « introuvable », sans rien lire", async () => {
    vi.stubEnv("CLIENT_ACCOUNT_VISIBLE", "false");
    await expect(replyAction(APPOINTMENT_ID, "CANCEL", withJs())).rejects.toThrow("NOT_FOUND");
    await expect(joinVideoAction(APPOINTMENT_ID, withJs())).rejects.toThrow("NOT_FOUND");
    expect(mocks.getSessionUser).not.toHaveBeenCalled();
    expect(mocks.forClientAccount).not.toHaveBeenCalled();
  });

  it("sans session (expirée) : C6 avec retour sur ce rendez-vous, sans rien lire", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    await expect(replyAction(APPOINTMENT_ID, "CANCEL", withJs())).rejects.toThrow(
      `REDIRECT /connexion?retour=${encodeURIComponent(`/mes-rendez-vous/${APPOINTMENT_ID}`)}`,
    );
    await expect(joinVideoAction(APPOINTMENT_ID, withJs())).rejects.toThrow(/^REDIRECT \/connexion\?retour=/);
    expect(mocks.forClientAccount).not.toHaveBeenCalled();
  });

  it("réponse : par la porte du compte de la session, avec l'identifiant lié ; introuvable : rien de notifié", async () => {
    mocks.applyReply.mockResolvedValue({ kind: "NOT_FOUND" });
    const path = await replyAction(APPOINTMENT_ID, "CANCEL", withJs());
    expect(mocks.forClientAccount).toHaveBeenCalledWith(expect.anything(), SESSION_USER.id);
    expect(mocks.applyReply).toHaveBeenCalledWith(APPOINTMENT_ID, "CANCEL", expect.any(Date));
    expect(path).toBe(`/mes-rendez-vous/${APPOINTMENT_ID}`);
    expect(mocks.notify).not.toHaveBeenCalled();
  });

  it("réponse inconnue : rien n'est écrit", async () => {
    await replyAction(APPOINTMENT_ID, "AUTRE" as "CANCEL", withJs());
    expect(mocks.applyReply).not.toHaveBeenCalled();
  });

  it("visio : lien `JOIN_VIDEO` du compte de la session ; refus : retour sur C4 ; visio cachée : rien de créé", async () => {
    mocks.createJoinVideoLink.mockResolvedValueOnce({ token: "jeton-visio" });
    expect(await joinVideoAction(APPOINTMENT_ID, withJs())).toBe("/visio/jeton-visio");
    expect(mocks.forClientAccount).toHaveBeenCalledWith(expect.anything(), SESSION_USER.id);
    expect(mocks.createJoinVideoLink).toHaveBeenCalledWith(APPOINTMENT_ID, expect.any(Date));

    mocks.createJoinVideoLink.mockResolvedValueOnce(null);
    expect(await joinVideoAction(APPOINTMENT_ID, withJs())).toBe(`/mes-rendez-vous/${APPOINTMENT_ID}`);

    mocks.createJoinVideoLink.mockClear();
    vi.stubEnv("VIDEO_VISIBLE", "false");
    expect(await joinVideoAction(APPOINTMENT_ID, withJs())).toBe(`/mes-rendez-vous/${APPOINTMENT_ID}`);
    expect(mocks.createJoinVideoLink).not.toHaveBeenCalled();
  });
});
