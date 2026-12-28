import { MESSAGES } from "@rdv/i18n";
import { describe, expect, it } from "vitest";
import { ADMIN_TEXTS } from "./admin-texts";

/** Tous les textes, fonctions comprises (appelées avec des valeurs d'exemple). */
function allTexts(node: unknown): string[] {
  if (typeof node === "string") return [node];
  if (typeof node === "function") return [String(node("EXEMPLE", "EXEMPLE"))];
  return Object.values(node as object).flatMap(allTexts);
}

describe("textes de l'administration (ticket 059-k)", () => {
  it("les textes réemployés sont ceux du reste du site, mot pour mot", () => {
    const { authCode, common, proAccount, proClients, product, proNav, proSettings } = MESSAGES.fr;
    expect(ADMIN_TEXTS.shared).toEqual({
      productName: product.name,
      menuLabel: proNav.label,
      signOut: proSettings.logout.label,
      loading: common.loading,
      offline: common.offline,
      genericError: common.error.generic,
      retry: common.retry,
      codeTitle: authCode.title,
      codeLabel: authCode.label,
      submit: authCode.submit,
      checking: authCode.checking,
      wrongCode: authCode.error.wrongCode,
      email: proAccount.login.email,
      phone: proAccount.login.phone,
      language: common.language.label,
      thisMonth: proClients.totals.thisMonth,
      allTime: proClients.totals.allTime,
      saving: common.saving,
      saved: proAccount.saved,
      saveFailed: proAccount.error.saveFailed,
    });
  });

  it("une ligne ne commence jamais par un signe : espaces insécables devant « : » (S-038)", () => {
    const texts = allTexts(ADMIN_TEXTS);
    expect(texts.length).toBeGreaterThan(50);
    expect(texts.filter((text) => /[^\u00A0]:/.test(text) || /[^\u202F][;!?]/.test(text))).toEqual([]);
  });
});
