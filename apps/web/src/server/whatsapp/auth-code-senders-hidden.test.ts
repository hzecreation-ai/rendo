import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clientLoginAction } from "../../app/(app)/(produit)/connexion/actions";
import { addClientPhoneAction } from "../../app/(app)/(produit)/mes-rendez-vous/ajouter-numero/actions";
import { proWhatsAppLoginAction } from "../../app/(app)/(produit)/pro/connexion/actions";
import { saveProfileAction } from "../../app/(app)/pro/(espace)/profil/actions";
import { changeProPhoneAction } from "../../app/(app)/pro/(espace)/reglages/whatsapp/actions";
import { initialWhatsAppCodeState } from "../../auth-code/whatsapp-code-state";

// Ticket 027-y, « Sécurité » : `WHATSAPP_MODE=real` peut être posé pour les rappels alors que les écrans du code sont
// encore cachés. Interrupteurs éteints, aucune des cinq actions qui envoient un code ne crée le client WhatsApp ni
// n'appelle le réseau, même avec une session ouverte et un numéro valable.
const mocks = vi.hoisted(() => ({
  getAuthCodeWhatsAppClient: vi.fn(),
  saveProfile: vi.fn(),
}));

vi.mock("./auth-code-whatsapp-client", () => ({
  getAuthCodeWhatsAppClient: mocks.getAuthCodeWhatsAppClient,
}));
vi.mock("@rdv/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getDb: () => ({}),
}));
vi.mock("../../auth/server", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAuth: () => ({}),
  getSessionUser: async () => ({ id: "user-1" }),
}));
vi.mock("../pro-guard", () => ({
  readProfileStep: async () => ({ user: { id: "user-1" }, account: { professional: null } }),
  requireReadyPro: async () => ({ user: { id: "user-1" }, account: { professional: null } }),
}));
vi.mock("../../pro-profile/profile-services", () => ({
  createProfileServices: () => ({ saveProfile: mocks.saveProfile, logError: vi.fn() }),
}));
vi.mock("next-intl/server", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getLocale: async () => "fr",
}));
vi.mock("next/headers", () => ({ cookies: async () => ({}), headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  redirect: (path: string) => {
    throw new Error(`REDIRECT ${path}`);
  },
}));

const fetchMock = vi.fn<typeof fetch>();

function codeForm(): FormData {
  const formData = new FormData();
  formData.set("intent", "send");
  formData.set("phone", "0612345678");
  return formData;
}

beforeEach(() => {
  vi.stubEnv("WHATSAPP_MODE", "real");
  vi.stubEnv("WHATSAPP_TOKEN", "jeton-de-test");
  vi.stubEnv("WHATSAPP_PHONE_NUMBER_ID", "106540352242922");
  vi.stubGlobal("fetch", fetchMock);
  mocks.saveProfile.mockResolvedValue({ status: "SAVED" });
});

afterEach(() => {
  expect(mocks.getAuthCodeWhatsAppClient).not.toHaveBeenCalled();
  expect(fetchMock).not.toHaveBeenCalled();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe.each([undefined, "false"])(
  "interrupteurs éteints (%j), WHATSAPP_MODE=real : aucun code ne part",
  (off) => {
    beforeEach(() => {
      vi.stubEnv("CLIENT_ACCOUNT_VISIBLE", off);
      vi.stubEnv("PRO_WHATSAPP_LOGIN_VISIBLE", off);
    });

    it.each([
      ["connexion du client", clientLoginAction],
      ["ajout du numéro du client", addClientPhoneAction],
      ["connexion du professionnel", proWhatsAppLoginAction],
      ["réglages WhatsApp du professionnel", changeProPhoneAction],
    ])("%s : introuvable", async (_name, action) => {
      await expect(action(initialWhatsAppCodeState(""), codeForm())).rejects.toThrow("NOT_FOUND");
    });

    it("profil du professionnel : enregistré sans code", async () => {
      const formData = codeForm();
      formData.set("intent", "save");
      formData.set("displayName", "Nadia Tazi");
      formData.set("profession", "Coach");
      const previous = {
        values: { displayName: "", profession: "", phone: "", email: "" },
        errors: {},
        isSaveFailed: false,
      };
      await expect(saveProfileAction(previous, formData)).rejects.toThrow(/^REDIRECT /);
      expect(mocks.saveProfile).toHaveBeenCalledOnce();
    });
  },
);
