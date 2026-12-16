import { describe, expect, it } from "vitest";
import buttonReply from "./fixtures/button-reply.json";
import { isValidWhatsAppSignature, signWhatsAppWebhookBody } from "./webhook-signature";

const APP_SECRET = "cle-secrete-de-test";
const BODY = '{"object":"whatsapp_business_account","entry":[]}';
// Calculée hors du code testé (`openssl dgst -sha256 -hmac "cle-secrete-de-test"`).
const REFERENCE_SIGNATURE = "sha256=328bee9d498216c43be21e1eba5cb93ab3683bca264eaf439cbd9f319cb1917a";

describe("signature X-Hub-Signature-256 des webhooks WhatsApp", () => {
  it("accepte une signature juste (valeur de référence calculée par openssl)", () => {
    expect(isValidWhatsAppSignature(BODY, REFERENCE_SIGNATURE, APP_SECRET)).toBe(true);
    expect(signWhatsAppWebhookBody(BODY, APP_SECRET)).toBe(REFERENCE_SIGNATURE);
  });

  it("accepte une signature juste sur un exemple officiel, corps en texte ou en octets", () => {
    const raw = JSON.stringify(buttonReply);
    const signature = signWhatsAppWebhookBody(raw, APP_SECRET);
    expect(isValidWhatsAppSignature(raw, signature, APP_SECRET)).toBe(true);
    expect(isValidWhatsAppSignature(new TextEncoder().encode(raw), signature, APP_SECRET)).toBe(true);
  });

  it("accepte un corps en arabe (octets UTF-8) et une empreinte en majuscules", () => {
    const raw = '{"text":{"body":"أؤكد موعدي"}}';
    const signature = signWhatsAppWebhookBody(raw, APP_SECRET);
    expect(isValidWhatsAppSignature(raw, signature, APP_SECRET)).toBe(true);
    expect(isValidWhatsAppSignature(raw, `sha256=${signature.slice(7).toUpperCase()}`, APP_SECRET)).toBe(
      true,
    );
  });

  it("refuse un corps modifié, même d'un seul espace", () => {
    expect(isValidWhatsAppSignature(`${BODY} `, REFERENCE_SIGNATURE, APP_SECRET)).toBe(false);
    expect(isValidWhatsAppSignature(BODY.replace("[]", "[{}]"), REFERENCE_SIGNATURE, APP_SECRET)).toBe(false);
  });

  it("refuse une signature faite avec une autre clé", () => {
    const forged = signWhatsAppWebhookBody(BODY, "autre-cle");
    expect(isValidWhatsAppSignature(BODY, forged, APP_SECRET)).toBe(false);
  });

  it.each([
    ["absente (undefined)", undefined],
    ["absente (null)", null],
    ["vide", ""],
    ["sans préfixe", REFERENCE_SIGNATURE.slice(7)],
    ["avec un autre algorithme", `sha1=${REFERENCE_SIGNATURE.slice(7)}`],
    ["tronquée", REFERENCE_SIGNATURE.slice(0, -2)],
    ["trop longue", `${REFERENCE_SIGNATURE}00`],
    ["avec des caractères non hexadécimaux", `sha256=${"z".repeat(64)}`],
  ])("refuse une signature %s", (_label, header) => {
    expect(isValidWhatsAppSignature(BODY, header, APP_SECRET)).toBe(false);
  });

  it("refuse tout quand la clé secrète manque (jamais de vérification avec une clé vide)", () => {
    const signedWithEmptyKey = signWhatsAppWebhookBody(BODY, "");
    expect(isValidWhatsAppSignature(BODY, signedWithEmptyKey, "")).toBe(false);
  });
});
