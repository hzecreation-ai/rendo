import type { DbClient, ProAccount } from "@rdv/db";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NO_PHONE_PROOF } from "../auth/paths";
import { readPhoneProofSettings } from "./pro-phone-proof";

const { readRateLimitCount } = vi.hoisted(() => ({ readRateLimitCount: vi.fn() }));
vi.mock("./rate-limit", () => ({ rateLimitHashKey: () => "cle", readRateLimitCount }));

const db = {} as DbClient;
const ON = { PRO_WHATSAPP_LOGIN_VISIBLE: "true", WA_AUTH_DAILY_CAP: "50" };

function account(facts: { proven?: boolean; declared?: boolean }): ProAccount {
  return {
    userName: "Nadia",
    hasProvenEmail: true,
    hasProvenPhone: facts.proven ?? false,
    provenPhoneE164: facts.proven ? "+212612345678" : null,
    professional: {
      declaredPhoneE164: facts.declared ? "+212612345678" : null,
    } as ProAccount["professional"],
  };
}

describe("règles du numéro lues par la garde (ticket 040-a, CA1 et CA7 bis ; revue + QA)", () => {
  beforeEach(() => readRateLimitCount.mockReset());

  it("interrupteur éteint ou absent : règles du ticket 009, aucune lecture du plafond", async () => {
    for (const environment of [
      {},
      { PRO_WHATSAPP_LOGIN_VISIBLE: "false" },
      { PRO_WHATSAPP_LOGIN_VISIBLE: "1" },
    ]) {
      expect(await readPhoneProofSettings(db, account({ declared: true }), environment)).toEqual(
        NO_PHONE_PROOF,
      );
    }
    expect(readRateLimitCount).not.toHaveBeenCalled();
  });

  it("interrupteur allumé, numéro prouvé ou absent : preuve exigée, plafond non lu", async () => {
    for (const facts of [{ proven: true, declared: true }, {}]) {
      expect(await readPhoneProofSettings(db, account(facts), ON)).toEqual({
        isPhoneProofRequired: true,
        isPhoneProofPaused: false,
      });
    }
    expect(readRateLimitCount).not.toHaveBeenCalled();
  });

  it("interrupteur allumé, numéro seulement déclaré : codes suspendus dès que le total égale le plafond", async () => {
    readRateLimitCount.mockResolvedValueOnce(49).mockResolvedValueOnce(50);
    const declared = account({ declared: true });
    expect((await readPhoneProofSettings(db, declared, ON)).isPhoneProofPaused).toBe(false);
    expect((await readPhoneProofSettings(db, declared, ON)).isPhoneProofPaused).toBe(true);
  });
});
