import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { hashWhatsAppMessageId } from "./whatsapp-message-id";

// BUG-031 : l'identifiant d'un message WhatsApp contient un numéro en base64, il n'est jamais rangé tel quel.
const KEY = "cle-de-test-seulement";
/** Exemple officiel de Meta : la partie en base64 contient « 16503879439 ». */
const BASE64_PART = "HBgLMTY1MDM4Nzk0MzkVAgASGBQzQUFERjg0NDEzNDdFODU3MUMxMAA=";
const ID = `wamid.${BASE64_PART}`;

describe("empreinte d'un identifiant de message WhatsApp", () => {
  it("même identifiant et même clé, même empreinte ; elle ne contient rien de l'identifiant", () => {
    const digest = hashWhatsAppMessageId(KEY, ID);
    expect(digest).toBe(hashWhatsAppMessageId(KEY, ID));
    expect(digest).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(digest).not.toContain("HBgL");
  });

  it("autre clé ou autre identifiant, autre empreinte ; le statut d'un événement compte aussi", () => {
    const digest = hashWhatsAppMessageId(KEY, ID);
    expect(hashWhatsAppMessageId("autre-cle", ID)).not.toBe(digest);
    expect(hashWhatsAppMessageId(KEY, `${ID}:SENT`)).not.toBe(digest);
    expect(hashWhatsAppMessageId(KEY, `${ID}:SENT`)).not.toBe(hashWhatsAppMessageId(KEY, `${ID}:READ`));
  });

  it("clé réservée à cet usage : différente d'un HMAC fait avec la clé nue", () => {
    expect(hashWhatsAppMessageId(KEY, ID)).not.toBe(createHmac("sha256", KEY).update(ID).digest("base64url"));
  });
});
